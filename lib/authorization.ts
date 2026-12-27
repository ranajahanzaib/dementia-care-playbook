import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { getAuth } from "./auth";
import { db, members } from "./db";
export type Role =
  | "owner"
  | "coordinator"
  | "caregiver"
  | "professional"
  | "viewer";
export function canWrite(role: string) {
  return ["owner", "coordinator", "caregiver", "professional"].includes(role);
}
export function canManage(role: string) {
  return role === "owner" || role === "coordinator";
}
export async function authorize(circleId: string) {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const [member] = await db
    .select()
    .from(members)
    .where(
      and(eq(members.circleId, circleId), eq(members.userId, session.user.id)),
    );
  return member ? { userId: session.user.id, role: member.role } : null;
}
export function sameOrigin(req: Request) {
  return (
    req.headers.get("origin") ===
    new URL(process.env.BETTER_AUTH_URL || "http://localhost:3000").origin
  );
}
