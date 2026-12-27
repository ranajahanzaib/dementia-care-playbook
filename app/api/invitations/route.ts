import { getAuth } from "@/lib/auth";
import { db, invitations, members, user } from "@/lib/db";
import { emailConfigured, sendAccountEmail } from "@/lib/email";
import { and, eq, gt, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("invite"),
    circleId: z.string(),
    email: z.email(),
    role: z.enum(["coordinator", "caregiver", "professional", "viewer"]),
  }),
  z.object({ action: z.literal("accept"), token: z.string().min(32).max(100) }),
  z.object({
    action: z.literal("revoke"),
    circleId: z.string(),
    id: z.string(),
  }),
  z.object({
    action: z.literal("remove"),
    circleId: z.string(),
    id: z.string(),
  }),
]);
export async function POST(req: Request) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  if (
    req.headers.get("origin") !==
    new URL(process.env.BETTER_AUTH_URL || "http://localhost:3000").origin
  )
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Invalid request" }, { status: 400 });
  const p = parsed.data;
  if (p.action === "accept") {
    if (!session.user.emailVerified)
      return Response.json(
        { error: "Verify your email before accepting an invitation" },
        { status: 403 },
      );
    const result = await db.transaction(async (tx) => {
      const [invite] = await tx
        .update(invitations)
        .set({ acceptedAt: new Date() })
        .where(
          and(
            eq(invitations.tokenHash, hash(p.token)),
            eq(invitations.email, session.user.email.toLowerCase()),
            eq(invitations.revoked, false),
            isNull(invitations.acceptedAt),
            gt(invitations.expiresAt, new Date()),
          ),
        )
        .returning();
      if (!invite) return false;
      const [existing] = await tx
        .select()
        .from(members)
        .where(
          and(
            eq(members.circleId, invite.circleId),
            eq(members.userId, session.user.id),
          ),
        );
      if (!existing)
        await tx
          .insert(members)
          .values({
            id: randomUUID(),
            circleId: invite.circleId,
            userId: session.user.id,
            role: invite.role,
          });
      return true;
    });
    return Response.json({ accepted: result }, { status: result ? 200 : 400 });
  }
  const [member] = await db
    .select()
    .from(members)
    .where(
      and(
        eq(members.circleId, p.circleId),
        eq(members.userId, session.user.id),
      ),
    );
  if (member?.role !== "owner")
    return Response.json({ error: "Forbidden" }, { status: 403 });
  if (p.action === "remove") {
    await db
      .delete(members)
      .where(
        and(
          eq(members.id, p.id),
          eq(members.circleId, p.circleId),
          eq(members.role, "caregiver"),
        ),
      );
    // Other non-owner roles can also be removed.
    await db
      .delete(members)
      .where(
        and(
          eq(members.id, p.id),
          eq(members.circleId, p.circleId),
          eq(members.role, "coordinator"),
        ),
      );
    await db
      .delete(members)
      .where(
        and(
          eq(members.id, p.id),
          eq(members.circleId, p.circleId),
          eq(members.role, "professional"),
        ),
      );
    await db
      .delete(members)
      .where(
        and(
          eq(members.id, p.id),
          eq(members.circleId, p.circleId),
          eq(members.role, "viewer"),
        ),
      );
    return Response.json({ ok: true });
  }
  if (p.action === "revoke") {
    await db
      .update(invitations)
      .set({ revoked: true })
      .where(
        and(eq(invitations.id, p.id), eq(invitations.circleId, p.circleId)),
      );
    return Response.json({ ok: true });
  }
  const token = randomBytes(32).toString("hex");
  const invitationId = randomUUID();
  await db
    .insert(invitations)
    .values({
      id: invitationId,
      circleId: p.circleId,
      email: p.email.toLowerCase(),
      role: p.role,
      tokenHash: hash(token),
      expiresAt: new Date(Date.now() + 7 * 86400000),
    });
  if (emailConfigured()) {
    try {
      await sendAccountEmail(
        p.email,
        "CareCircle invitation",
        "You have been invited to a care circle. Sign in to CareCircle and enter this invitation token: " +
          token,
      );
    } catch {
      await db
        .update(invitations)
        .set({ revoked: true })
        .where(eq(invitations.id, invitationId));
      return Response.json(
        { error: "Invitation email could not be sent" },
        { status: 502 },
      );
    }
  }
  return Response.json({ token });
}

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("circleId") || "";
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const [owner] = await db
    .select()
    .from(members)
    .where(and(eq(members.circleId, id), eq(members.userId, session.user.id)));
  if (owner?.role !== "owner")
    return Response.json({ error: "Forbidden" }, { status: 403 });
  const people = await db
    .select({ id: members.id, name: user.name, role: members.role })
    .from(members)
    .innerJoin(user, eq(user.id, members.userId))
    .where(eq(members.circleId, id));
  const pending = await db
    .select({
      id: invitations.id,
      email: invitations.email,
      expiresAt: invitations.expiresAt,
      revoked: invitations.revoked,
      acceptedAt: invitations.acceptedAt,
    })
    .from(invitations)
    .where(eq(invitations.circleId, id));
  return Response.json({ people, pending });
}
