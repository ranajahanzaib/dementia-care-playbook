"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
type Slot = { id: string; userId: string; startsAt: string; endsAt: string };
export default function Availability({ circleId }: { circleId: string }) {
  const client = useQueryClient(),
    key = ["availability", circleId];
  const query = useQuery<Slot[]>({
    queryKey: key,
    queryFn: async () => {
      const r = await fetch(
        "/api/availability?circleId=" + encodeURIComponent(circleId),
      );
      if (!r.ok) throw Error("Could not load availability");
      return r.json();
    },
  });
  const [start, setStart] = useState(""),
    [end, setEnd] = useState("");
  const mutation = useMutation({
    mutationFn: async (body: unknown) => {
      const r = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(body as object), circleId }),
      });
      if (!r.ok) throw Error("Could not update availability");
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  return (
    <section className="card pad">
      <h2>Caregiver availability</h2>
      {query.data?.map((s) => (
        <div className="listRow" key={s.id}>
          <span>
            {new Date(s.startsAt).toLocaleString()} –{" "}
            {new Date(s.endsAt).toLocaleString()}
          </span>
          <button
            className="outline"
            onClick={() => mutation.mutate({ action: "remove", id: s.id })}
          >
            Remove my availability
          </button>
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate({
            action: "add",
            start: new Date(start).toISOString(),
            end: new Date(end).toISOString(),
          });
        }}
      >
        <label>
          Available from
          <input
            required
            type="datetime-local"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label>
          Available until
          <input
            required
            type="datetime-local"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </label>
        <button className="primary">Add availability</button>
      </form>
      {mutation.error && <p role="alert">{mutation.error.message}</p>}
    </section>
  );
}
