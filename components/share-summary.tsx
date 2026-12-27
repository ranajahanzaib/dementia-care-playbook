"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
type Link = { id: string; expiresAt: string; revokedAt: string | null };
export default function ShareSummary({ circleId }: { circleId: string }) {
  const client = useQueryClient(),
    key = ["share-links", circleId];
  const query = useQuery<Link[] | null>({
    queryKey: key,
    queryFn: async () => {
      const r = await fetch(
        "/api/share?circleId=" + encodeURIComponent(circleId),
      );
      return r.ok ? r.json() : null;
    },
  });
  const [now] = useState(() => Date.now());
  const [sections, setSections] = useState<string[]>([]),
    [hours, setHours] = useState(1),
    [url, setUrl] = useState("");
  const mutation = useMutation({
    mutationFn: async (body: unknown) => {
      const r = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(body as object), circleId }),
      });
      if (!r.ok) throw Error("Could not update sharing");
      return r.json();
    },
    onSuccess: (data) => {
      setUrl(data.url || "");
      void client.invalidateQueries({ queryKey: key });
    },
  });
  if (!query.data) return null;
  return (
    <section className="card pad">
      <h2>Share a care summary</h2>
      <p>
        Anyone with the link can read the selected snapshot until it expires or
        is revoked. Share it privately.
      </p>
      {["name", "preferences", "responsibilities"].map((s) => (
        <label key={s} className="checkLabel">
          <input
            type="checkbox"
            checked={sections.includes(s)}
            onChange={(e) =>
              setSections((v) =>
                e.target.checked ? [...v, s] : v.filter((x) => x !== s),
              )
            }
          />
          {s}
        </label>
      ))}
      <label>
        Expires in hours
        <input
          type="number"
          min={1}
          max={24}
          value={hours}
          onChange={(e) => setHours(+e.target.value)}
        />
      </label>
      <button
        className="primary"
        disabled={!sections.length}
        onClick={() => mutation.mutate({ action: "create", sections, hours })}
      >
        Create private link
      </button>
      {url && (
        <label>
          Summary link
          <input readOnly value={url} />
        </label>
      )}
      {query.data
        .filter((l) => !l.revokedAt && Date.parse(l.expiresAt) > now)
        .map((l) => (
          <div key={l.id} className="listRow">
            <span>Expires {new Date(l.expiresAt).toLocaleString()}</span>
            <button
              className="outline"
              onClick={() => mutation.mutate({ action: "revoke", id: l.id })}
            >
              Revoke
            </button>
          </div>
        ))}
      {mutation.error && <p role="alert">{mutation.error.message}</p>}
    </section>
  );
}
