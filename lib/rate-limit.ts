import { sql } from "drizzle-orm";
import { createHash } from "node:crypto";
import { db, rateLimits } from "./db";
export async function allowAttempt(
  key: string,
  limit: number,
  seconds: number,
) {
  const hash = createHash("sha256").update(key).digest("hex");
  const [row] = await db
    .insert(rateLimits)
    .values({ key: hash, windowStart: new Date(), count: 1 })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.windowStart} < now() - ${seconds} * interval '1 second' then 1 else ${rateLimits.count} + 1 end`,
        windowStart: sql`case when ${rateLimits.windowStart} < now() - ${seconds} * interval '1 second' then now() else ${rateLimits.windowStart} end`,
      },
    })
    .returning();
  return row.count <= limit;
}
