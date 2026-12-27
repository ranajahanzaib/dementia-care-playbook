"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
type Handover = {
  id: string;
  toId: string;
  fromId: string;
  notes: string;
  acknowledgedAt: string | null;
};
type Person = { userId: string; name: string };
export default function Handover({ circleId }: { circleId: string }) {
  const client = useQueryClient(),
    [to, setTo] = useState(""),
    [notes, setNotes] = useState("");
  const query = useQuery<Handover[]>({
    queryKey: ["handovers", circleId],
    queryFn: async () => {
      const r = await fetch(
        "/api/handover?circleId=" + encodeURIComponent(circleId),
      );
      if (!r.ok) throw Error("Could not load handovers");
      return r.json();
    },
  });
  const rota = useQuery<{ people: Person[]; userId: string }>({
    queryKey: ["rota", circleId],
    enabled: false,
  });
  const mutation = useMutation({
    mutationFn: async (body: unknown) => {
      const r = await fetch("/api/handover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(body as object), circleId }),
      });
      if (!r.ok) throw Error("Could not update handover");
    },
    onSuccess: () => {
      setNotes("");
      setTo("");
      void client.invalidateQueries({ queryKey: ["handovers", circleId] });
    },
  });
  const name = (id: string) =>
    rota.data?.people.find((p) => p.userId === id)?.name || "Caregiver";
  return (
    <section className="card pad">
      <h2>Care handovers</h2>
      {query.data?.map((h) => (
        <div className="listRow" key={h.id}>
          <div>
            <b>
              {name(h.fromId)} to {name(h.toId)}
            </b>
            <p>{h.notes}</p>
            <small>
              {h.acknowledgedAt ? "Acknowledged" : "Awaiting acknowledgement"}
            </small>
          </div>
          {!h.acknowledgedAt && h.toId === rota.data?.userId && (
            <button
              className="outline"
              onClick={() =>
                mutation.mutate({ action: "acknowledge", id: h.id })
              }
            >
              Acknowledge
            </button>
          )}
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate({ action: "create", toId: to, notes });
        }}
      >
        <label>
          Incoming caregiver
          <select required value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">Choose caregiver</option>
            {rota.data?.people
              .filter((p) => p.userId !== rota.data?.userId)
              .map((p) => (
                <option key={p.userId} value={p.userId}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          Immediate responsibilities and observations
          <textarea
            value={notes}
            maxLength={3000}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
        <button className="primary">Create handover</button>
      </form>
      {mutation.error && <p role="alert">{mutation.error.message}</p>}
    </section>
  );
}
