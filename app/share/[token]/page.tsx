import { db, shareLinks } from "@/lib/db";
import { and, eq, gt, isNull } from "drizzle-orm";
import { notFound } from "next/navigation";
import { createHash } from "node:crypto";
import { z } from "zod";
export const dynamic = "force-dynamic";
export const metadata = {
  robots: { index: false, follow: false },
  title: "Shared care summary",
  referrer: "no-referrer" as const,
};
export default async function Shared({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const hash = createHash("sha256").update(token).digest("hex");
  const [link] = await db
    .select()
    .from(shareLinks)
    .where(
      and(
        eq(shareLinks.tokenHash, hash),
        gt(shareLinks.expiresAt, new Date()),
        isNull(shareLinks.revokedAt),
      ),
    );
  if (!link) notFound();
  const parsed = z
    .object({
      name: z.string().optional(),
      updatedAt: z.string(),
      preferences: z.array(z.string()).optional(),
      responsibilities: z.array(z.string()).optional(),
    })
    .safeParse(link.snapshot);
  if (!parsed.success) notFound();
  const s = parsed.data;
  return (
    <main className="sharedPlan">
      <article className="carePlan">
        <h1>Family care and preference summary</h1>
        <p>
          {s.name || "Shared summary"} · Updated{" "}
          {new Date(s.updatedAt).toLocaleDateString()}
        </p>
        {s.preferences && (
          <section>
            <h2>Family preferences</h2>
            {s.preferences.map((v, i) => (
              <p key={i}>{v}</p>
            ))}
          </section>
        )}
        {s.responsibilities && (
          <section>
            <h2>Responsibilities</h2>
            {s.responsibilities.map((v, i) => (
              <p key={i}>{v}</p>
            ))}
          </section>
        )}
        <p>
          Family care and preference summary. This is not a medical treatment
          plan.
        </p>
      </article>
    </main>
  );
}
