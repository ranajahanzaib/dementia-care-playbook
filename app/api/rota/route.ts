import {
  authorize,
  canManage,
  canWrite,
  sameOrigin,
} from "@/lib/authorization";
import {
  auditLogs,
  careShifts,
  db,
  members,
  notifications,
  recurrence,
  swapRequests,
  user,
} from "@/lib/db";
import { overlaps, weeklyOccurrences } from "@/lib/scheduling";
import { and, eq, gt, lt, ne, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
const base = { circleId: z.string().min(1) };
const input = z.discriminatedUnion("action", [
  z.object({
    ...base,
    action: z.literal("create"),
    title: z.string().trim().min(1).max(120),
    start: z.iso.datetime(),
    end: z.iso.datetime(),
    zone: z.string().min(1).max(80),
    assignee: z.string().optional(),
    weeks: z.number().int().min(1).max(12).default(1),
  }),
  z.object({ ...base, action: z.literal("claim"), shiftId: z.string() }),
  z.object({
    ...base,
    action: z.literal("swap"),
    shiftId: z.string(),
    recipientId: z.string(),
  }),
  z.object({ ...base, action: z.literal("acceptSwap"), requestId: z.string() }),
  z.object({ ...base, action: z.literal("confirm"), shiftId: z.string() }),
]);
export async function GET(req: Request) {
  const circleId = new URL(req.url).searchParams.get("circleId") || "";
  const member = await authorize(circleId);
  if (!member) return Response.json({ error: "Forbidden" }, { status: 403 });
  const shifts = await db
    .select()
    .from(careShifts)
    .where(eq(careShifts.circleId, circleId));
  const swaps = await db
    .select({
      id: swapRequests.id,
      shiftId: swapRequests.shiftId,
      recipientId: swapRequests.recipientId,
      status: swapRequests.status,
    })
    .from(swapRequests)
    .innerJoin(careShifts, eq(careShifts.id, swapRequests.shiftId))
    .where(eq(careShifts.circleId, circleId));
  const people = await db
    .select({ userId: members.userId, name: user.name })
    .from(members)
    .innerJoin(user, eq(user.id, members.userId))
    .where(eq(members.circleId, circleId));
  return Response.json({
    shifts,
    swaps,
    people,
    userId: member.userId,
    role: member.role,
  });
}
export async function POST(req: Request) {
  if (!sameOrigin(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Invalid request" }, { status: 400 });
  const p = parsed.data,
    member = await authorize(p.circleId);
  if (!member || !canWrite(member.role))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  try {
    await db.transaction(async (tx) => {
      // Serialize changes within the circle, including overlap checks and claims.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${p.circleId}, 0))`,
      );
      const audit = async (action: string, id: string) => {
        await tx
          .insert(auditLogs)
          .values({
            id: randomUUID(),
            circleId: p.circleId,
            actorId: member.userId,
            action,
            entityId: id,
          });
      };
      const isMember = async (id: string) => {
        const [m] = await tx
          .select()
          .from(members)
          .where(and(eq(members.circleId, p.circleId), eq(members.userId, id)));
        return !!m;
      };
      const conflict = async (
        id: string,
        start: Date,
        end: Date,
        exclude = "",
      ) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${id}, 2))`,
        );
        const rows = await tx
          .select()
          .from(careShifts)
          .where(
            and(
              eq(careShifts.caregiverId, id),
              lt(careShifts.startsAt, end),
              gt(careShifts.endsAt, start),
              ne(careShifts.id, exclude),
            ),
          );
        if (rows.length) throw new Error("Caregiver has an overlapping shift");
      };
      if (p.action === "create") {
        if (!canManage(member.role))
          throw new Error("Only coordinators can schedule shifts");
        if (p.assignee && !(await isMember(p.assignee)))
          throw new Error("Caregiver is outside this circle");
        const dates = weeklyOccurrences(p.start, p.end, p.zone, p.weeks);
        if (
          dates.some(
            (d, i) =>
              d.end <= d.start ||
              dates.slice(0, i).some((prev) => overlaps(prev, d)),
          )
        )
          throw new Error("Invalid or overlapping shift times");
        let recurrenceId: string | undefined;
        if (p.weeks > 1) {
          recurrenceId = randomUUID();
          await tx
            .insert(recurrence)
            .values({
              id: recurrenceId,
              circleId: p.circleId,
              rule: `weekly:${p.weeks}`,
              timezone: p.zone,
            });
        }
        for (const d of dates) {
          if (p.assignee) await conflict(p.assignee, d.start, d.end);
          const id = randomUUID();
          await tx
            .insert(careShifts)
            .values({
              id,
              circleId: p.circleId,
              title: p.title,
              confirmation:
                p.assignee && p.assignee !== member.userId
                  ? "pending"
                  : "confirmed",
              caregiverId: p.assignee || null,
              startsAt: d.start,
              endsAt: d.end,
              timezone: p.zone,
              recurrenceId,
            });
          await audit("shift.created", id);
          if (p.assignee && p.assignee !== member.userId)
            await tx
              .insert(notifications)
              .values({
                id: randomUUID(),
                userId: p.assignee,
                circleId: p.circleId,
                kind: "shift_confirmation",
              });
        }
        return;
      }
      if (p.action === "acceptSwap") {
        const [r] = await tx
          .select({ request: swapRequests, shift: careShifts })
          .from(swapRequests)
          .innerJoin(careShifts, eq(careShifts.id, swapRequests.shiftId))
          .where(
            and(
              eq(swapRequests.id, p.requestId),
              eq(careShifts.circleId, p.circleId),
            ),
          );
        if (
          !r ||
          r.request.recipientId !== member.userId ||
          r.request.status !== "pending" ||
          r.shift.caregiverId !== r.request.requesterId
        )
          throw new Error("Swap is unavailable");
        await conflict(
          member.userId,
          r.shift.startsAt,
          r.shift.endsAt,
          r.shift.id,
        );
        await tx
          .update(careShifts)
          .set({ caregiverId: member.userId })
          .where(eq(careShifts.id, r.shift.id));
        await tx
          .update(swapRequests)
          .set({ status: "accepted" })
          .where(eq(swapRequests.id, r.request.id));
        await audit("swap.accepted", r.request.id);
        return;
      }
      const [shift] = await tx
        .select()
        .from(careShifts)
        .where(
          and(
            eq(careShifts.id, p.shiftId),
            eq(careShifts.circleId, p.circleId),
          ),
        );
      if (!shift) throw new Error("Shift unavailable");
      if (p.action === "confirm") {
        if (
          shift.caregiverId !== member.userId ||
          shift.confirmation !== "pending"
        )
          throw Error("Confirmation unavailable");
        await tx
          .update(careShifts)
          .set({ confirmation: "confirmed" })
          .where(eq(careShifts.id, shift.id));
        await audit("shift.confirmed", shift.id);
        return;
      }
      if (p.action === "claim") {
        if (shift.caregiverId) throw new Error("Shift already claimed");
        await conflict(member.userId, shift.startsAt, shift.endsAt, shift.id);
        await tx
          .update(careShifts)
          .set({ caregiverId: member.userId })
          .where(eq(careShifts.id, shift.id));
        await audit("shift.claimed", shift.id);
        return;
      }
      if (
        shift.caregiverId !== member.userId ||
        p.recipientId === member.userId ||
        !(await isMember(p.recipientId))
      )
        throw new Error("Swap is unavailable");
      const id = randomUUID();
      await tx
        .insert(swapRequests)
        .values({
          id,
          shiftId: shift.id,
          requesterId: member.userId,
          recipientId: p.recipientId,
        });
      await tx
        .insert(notifications)
        .values({
          id: randomUUID(),
          userId: p.recipientId,
          circleId: p.circleId,
          kind: "shift_swap",
        });
      await audit("swap.requested", id);
    });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Could not update schedule",
      },
      { status: 409 },
    );
  }
}
