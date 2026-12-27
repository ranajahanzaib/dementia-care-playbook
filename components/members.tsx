"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
type People = {
  people: { id: string; name: string; role: string }[];
  pending: {
    id: string;
    email: string;
    expiresAt: string;
    revoked: boolean;
    acceptedAt: string | null;
  }[];
};
export default function MemberAdmin({ circleId }: { circleId: string }) {
  const client = useQueryClient(),
    key = ["member-admin", circleId];
  const query = useQuery<People | null>({
    queryKey: key,
    queryFn: async () => {
      const r = await fetch(
        "/api/invitations?circleId=" + encodeURIComponent(circleId),
      );
      return r.ok ? r.json() : null;
    },
  });
  const mutation = useMutation({
    mutationFn: async ({ action, id }: { action: string; id: string }) => {
      const r = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, circleId }),
      });
      if (!r.ok) throw Error("Could not update access");
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  if (!query.data) return null;
  return (
    <section className="card pad">
      <h2>Manage circle access</h2>
      {query.data.people.map((p) => (
        <div className="listRow" key={p.id}>
          <b>
            {p.name} · {p.role}
          </b>
          {p.role !== "owner" && (
            <button
              className="outline"
              onClick={() => mutation.mutate({ action: "remove", id: p.id })}
            >
              Remove access
            </button>
          )}
        </div>
      ))}
      <h3>Invitations</h3>
      {query.data.pending
        .filter((p) => !p.revoked && !p.acceptedAt)
        .map((p) => (
          <div className="listRow" key={p.id}>
            <span>
              {p.email} · Expires {new Date(p.expiresAt).toLocaleDateString()}
            </span>
            <button
              className="outline"
              onClick={() => mutation.mutate({ action: "revoke", id: p.id })}
            >
              Revoke
            </button>
          </div>
        ))}
      {mutation.error && <p role="alert">{mutation.error.message}</p>}
    </section>
  );
}
