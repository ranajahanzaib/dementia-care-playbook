import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { describe, expect, it } from "vitest";
const origin = process.env.TEST_ORIGIN;
describe.skipIf(!origin)("private care workspace", () => {
  it("isolates circles, accepts invitations and serializes shift claims", async () => {
    const base = origin!;
    async function request(path: string, body?: unknown, cookie = "") {
      return fetch(base + path, {
        method: body ? "POST" : "GET",
        headers: {
          origin: base,
          "content-type": "application/json",
          ...(cookie ? { cookie } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    }
    async function signup() {
      const email = randomUUID() + "@example.test";
      const r = await request("/api/auth/sign-up/email", {
        name: "Test caregiver",
        email,
        password: "Test-password-" + randomUUID(),
      });
      expect(r.status).toBe(200);
      const cookie = r.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ");
      return { email, cookie };
    }
    const owner = await signup(),
      other = await signup();
    if (!process.env.DATABASE_URL)
      throw Error("Integration tests require a disposable DATABASE_URL");
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    try {
      await pool.query(
        'update "user" set "emailVerified" = true where email = $1',
        [other.email],
      );
    } finally {
      await pool.end();
    }
    const created = await request(
      "/api/workspace",
      {
        name: "Test circle",
        data: { episodes: [], entries: [], shifts: [], handover: false },
      },
      owner.cookie,
    );
    expect(created.status).toBe(200);
    const { id } = await created.json();
    expect(
      (await request("/api/records?circleId=" + id, undefined, other.cookie))
        .status,
    ).toBe(403);
    const invite = await request(
      "/api/invitations",
      { action: "invite", circleId: id, email: other.email, role: "caregiver" },
      owner.cookie,
    );
    expect(invite.status).toBe(200);
    const { token } = await invite.json();
    expect(
      (
        await request(
          "/api/invitations",
          { action: "accept", token },
          other.cookie,
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await request(
          "/api/invitations",
          { action: "accept", token },
          other.cookie,
        )
      ).status,
    ).toBe(400);
    const episode = await request(
      "/api/records",
      {
        kind: "episode",
        circleId: id,
        scenario: 2,
        date: new Date().toISOString(),
        caregiver: "Test caregiver",
        strategy: "Observed approach",
        outcome: "Helpful",
        notes: "Fictional",
      },
      other.cookie,
    );
    expect(episode.status).toBe(200);
    const shift = await request(
      "/api/rota",
      {
        action: "create",
        circleId: id,
        title: "Companionship",
        start: "2030-01-01T10:00:00Z",
        end: "2030-01-01T12:00:00Z",
        zone: "UTC",
      },
      owner.cookie,
    );
    expect(shift.status).toBe(200);
    const rota = await (
      await request("/api/rota?circleId=" + id, undefined, owner.cookie)
    ).json();
    const claims = await Promise.all(
      [owner, other].map((p) =>
        request(
          "/api/rota",
          { action: "claim", circleId: id, shiftId: rota.shifts[0].id },
          p.cookie,
        ),
      ),
    );
    expect(claims.map((r) => r.status).sort()).toEqual([200, 409]);
  }, 30000);
});
