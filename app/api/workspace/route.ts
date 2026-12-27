import { getAuth } from "@/lib/auth";
import { sameOrigin } from "@/lib/authorization";
import { auditLogs, circles, db, members, user } from "@/lib/db";
import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { randomUUID } from "node:crypto";
import { z } from "zod";
export async function GET() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const rows = await db
    .select({ id: circles.id, name: circles.name, data: circles.data })
    .from(circles)
    .innerJoin(members, eq(members.circleId, circles.id))
    .where(eq(members.userId, session.user.id));
  const memberRows = rows.length
    ? await db
        .select({ name: user.name })
        .from(members)
        .innerJoin(user, eq(user.id, members.userId))
        .where(eq(members.circleId, rows[0].id))
    : [];
  return Response.json(
    {
      circles: rows,
      user: { name: session.user.name },
      members: memberRows.map((m) => m.name),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function POST(req: Request) {
  if (!sameOrigin(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const p = z
    .object({
      name: z.string().trim().min(1).max(100),
      initial: z.boolean().optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!p.success)
    return Response.json({ error: "Invalid circle name" }, { status: 400 });
  const id = await db.transaction(async (tx) => {
    if (p.data.initial) {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${session.user.id}))`,
      );
      const [existing] = await tx
        .select({ id: circles.id })
        .from(circles)
        .innerJoin(members, eq(members.circleId, circles.id))
        .where(and(eq(members.userId, session.user.id)));
      if (existing) return existing.id;
    }
    const id = randomUUID();
    await tx
      .insert(circles)
      .values({
        id,
        name: p.data.name,
        ownerId: session.user.id,
        data: { episodes: [], entries: [], shifts: [], handover: false },
      });
    await tx
      .insert(members)
      .values({
        id: randomUUID(),
        circleId: id,
        userId: session.user.id,
        role: "owner",
      });
    await tx
      .insert(auditLogs)
      .values({
        id: randomUUID(),
        circleId: id,
        actorId: session.user.id,
        action: "circle.created",
        entityId: id,
      });
    return id;
  });
  return Response.json({ id });
}
