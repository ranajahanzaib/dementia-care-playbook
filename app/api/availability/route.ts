import { authorize, canWrite, sameOrigin } from "@/lib/authorization";
import { availability, db } from "@/lib/db";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
export async function GET(req: Request) {
  const circleId = new URL(req.url).searchParams.get("circleId") || "";
  if (!(await authorize(circleId)))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  return Response.json(
    await db
      .select()
      .from(availability)
      .where(eq(availability.circleId, circleId)),
  );
}
export async function POST(req: Request) {
  if (!sameOrigin(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const p = z
    .discriminatedUnion("action", [
      z.object({
        action: z.literal("add"),
        circleId: z.string(),
        start: z.iso.datetime(),
        end: z.iso.datetime(),
      }),
      z.object({
        action: z.literal("remove"),
        circleId: z.string(),
        id: z.string(),
      }),
    ])
    .safeParse(await req.json().catch(() => null));
  if (!p.success)
    return Response.json({ error: "Invalid availability" }, { status: 400 });
  const d = p.data,
    m = await authorize(d.circleId);
  if (!m || !canWrite(m.role))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  if (d.action === "add") {
    const start = new Date(d.start),
      end = new Date(d.end);
    if (end <= start)
      return Response.json({ error: "End must follow start" }, { status: 400 });
    await db
      .insert(availability)
      .values({
        id: randomUUID(),
        circleId: d.circleId,
        userId: m.userId,
        startsAt: start,
        endsAt: end,
      });
  } else
    await db
      .delete(availability)
      .where(
        and(
          eq(availability.id, d.id),
          eq(availability.circleId, d.circleId),
          eq(availability.userId, m.userId),
        ),
      );
  return Response.json({ ok: true });
}
