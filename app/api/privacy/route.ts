import { getAuth } from "@/lib/auth";
import { authorize, sameOrigin } from "@/lib/authorization";
import {
  account,
  circles,
  contentReviews,
  db,
  episodeLogs,
  members,
  notifications,
  strategyVersions,
  user,
} from "@/lib/db";
import { allowAttempt } from "@/lib/rate-limit";
import { verifyPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
export async function GET() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const memberships = await db
    .select()
    .from(members)
    .where(eq(members.userId, session.user.id));
  // Export the caller's account and their own observations only.
  const episodes = await db
    .select()
    .from(episodeLogs)
    .where(eq(episodeLogs.caregiverId, session.user.id));
  const notices = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, session.user.id));
  return Response.json(
    {
      account: { name: session.user.name, email: session.user.email },
      memberships: memberships.map((m) => ({
        circleId: m.circleId,
        role: m.role,
      })),
      episodes,
      notifications: notices,
    },
    {
      headers: {
        "Content-Disposition": 'attachment; filename="carecircle-export.json"',
        "Cache-Control": "no-store",
      },
    },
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
      action: z.enum(["delete-account", "delete-circle"]),
      password: z.string().min(1).max(256),
      circleId: z.string().optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!p.success)
    return Response.json({ error: "Invalid request" }, { status: 400 });
  if (!(await allowAttempt("privacy:" + session.user.id, 10, 900)))
    return Response.json(
      { error: "Too many attempts. Try again later." },
      { status: 429 },
    );
  const [credential] = await db
    .select()
    .from(account)
    .where(
      and(
        eq(account.userId, session.user.id),
        eq(account.providerId, "credential"),
      ),
    );
  if (
    !credential?.password ||
    !(await verifyPassword({
      hash: credential.password,
      password: p.data.password,
    }))
  )
    return Response.json({ error: "Password incorrect" }, { status: 403 });
  if (p.data.action === "delete-circle") {
    const m = await authorize(p.data.circleId || "");
    if (m?.role !== "owner")
      return Response.json({ error: "Forbidden" }, { status: 403 });
    await db.delete(circles).where(eq(circles.id, p.data.circleId!));
  } else {
    const owned = await db
      .select()
      .from(circles)
      .where(eq(circles.ownerId, session.user.id));
    if (owned.length)
      return Response.json(
        { error: "Delete or transfer owned circles first" },
        { status: 409 },
      );
    await db.transaction(async (tx) => {
      await tx
        .update(episodeLogs)
        .set({ caregiverName: "Former caregiver", caregiverId: null })
        .where(eq(episodeLogs.caregiverId, session.user.id));
      const reviews = await tx
        .select()
        .from(contentReviews)
        .where(eq(contentReviews.reviewerId, session.user.id));
      for (const review of reviews)
        await tx
          .update(strategyVersions)
          .set({ status: "archived" })
          .where(eq(strategyVersions.id, review.versionId));
      await tx.delete(user).where(eq(user.id, session.user.id));
    });
    const response = Response.json({ ok: true });
    // The session row is deleted with the user. Clear browser cookies on the client by signing out.
    return response;
  }
  return Response.json({ ok: true });
}
