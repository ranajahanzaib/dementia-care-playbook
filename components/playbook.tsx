"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
type Entry = {
  id: string;
  title: string;
  body: string;
  category: string;
  status: string;
  revision: number;
};
const categories = [
  "communication",
  "routine",
  "activity",
  "environment",
  "boundary",
  "approach",
  "observation",
];
export default function Playbook({
  circleId,
  onPlan,
}: {
  circleId: string;
  onPlan: () => void;
}) {
  const client = useQueryClient(),
    [id, setId] = useState(""),
    [title, setTitle] = useState(""),
    [body, setBody] = useState(""),
    [category, setCategory] = useState("observation"),
    [archived, setArchived] = useState(false);
  const query = useQuery<{ entries: Entry[] }>({
    queryKey: ["records", circleId],
    queryFn: async () => {
      const r = await fetch(
        "/api/records?circleId=" + encodeURIComponent(circleId),
      );
      if (!r.ok) throw Error("Could not load playbook");
      return r.json();
    },
  });
  const suggestions = useQuery<{
    role: string;
    suggestions: { id: string; title: string; body: string; status: string }[];
  }>({
    queryKey: ["suggestions", circleId],
    queryFn: async () => {
      const r = await fetch(
        "/api/suggestions?circleId=" + encodeURIComponent(circleId),
      );
      if (!r.ok) throw Error("Could not load suggestions");
      return r.json();
    },
  });
  const review = useMutation({
    mutationFn: async ({ action, id }: { action: string; id: string }) => {
      const r = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, circleId }),
      });
      if (!r.ok) throw Error("Could not review suggestion");
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["suggestions", circleId] });
      void client.invalidateQueries({ queryKey: ["records", circleId] });
      void client.invalidateQueries({ queryKey: ["suggestions", circleId] });
    },
  });
  const save = useMutation({
    mutationFn: async () => {
      const suggest =
        !!id &&
        !["owner", "coordinator"].includes(suggestions.data?.role || "");
      const r = await fetch(suggest ? "/api/suggestions" : "/api/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          suggest
            ? {
                action: "suggest",
                circleId,
                entryId: id,
                title,
                body,
                category,
              }
            : {
                kind: "entry",
                circleId,
                id: id || undefined,
                title,
                text: body,
                category,
                archived,
              },
        ),
      });
      if (!r.ok) throw Error((await r.json()).error || "Could not save");
    },
    onSuccess: () => {
      setId("");
      setTitle("");
      setBody("");
      setArchived(false);
      void client.invalidateQueries({ queryKey: ["records", circleId] });
      void client.invalidateQueries({ queryKey: ["suggestions", circleId] });
    },
  });
  function edit(e: Entry) {
    setId(e.id);
    setTitle(e.title);
    setBody(e.body);
    setCategory(e.category);
    setArchived(e.status === "archived");
  }
  return (
    <section className="card pad">
      <h2>Family playbook</h2>
      <button className="outline" onClick={onPlan}>
        Care summary
      </button>
      {query.data?.entries.map((e) => (
        <div className="listRow" key={e.id}>
          <div>
            <b>{e.title}</b>
            <p>{e.body}</p>
            <small>
              Family {e.category} · {e.status} · Revision {e.revision}
            </small>
          </div>
          <button className="outline" onClick={() => edit(e)}>
            Review
          </button>
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <h3>{id ? "Review entry" : "Add observation"}</h3>
        <label>
          Title
          <input
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          Category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Observation
          <textarea
            required
            maxLength={5000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </label>
        {id && (
          <label className="checkLabel">
            <input
              type="checkbox"
              checked={archived}
              onChange={(e) => setArchived(e.target.checked)}
            />
            Archive entry
          </label>
        )}
        <button className="primary">
          {id &&
          !["owner", "coordinator"].includes(suggestions.data?.role || "")
            ? "Suggest update"
            : "Save entry"}
        </button>
        {id && (
          <button
            type="button"
            className="outline"
            onClick={() => {
              setId("");
              setTitle("");
              setBody("");
              setArchived(false);
            }}
          >
            Cancel editing
          </button>
        )}
        {save.error && <p role="alert">{save.error.message}</p>}
      </form>
      <h3>Suggested updates</h3>
      {suggestions.data?.suggestions
        .filter((s) => s.status === "pending")
        .map((s) => (
          <div className="listRow" key={s.id}>
            <div>
              <b>{s.title}</b>
              <p>{s.body}</p>
            </div>
            {["owner", "coordinator"].includes(
              suggestions.data?.role || "",
            ) && (
              <>
                <button
                  className="outline"
                  onClick={() => review.mutate({ action: "approve", id: s.id })}
                >
                  Approve
                </button>
                <button
                  className="outline"
                  onClick={() => review.mutate({ action: "reject", id: s.id })}
                >
                  Reject
                </button>
              </>
            )}
          </div>
        ))}
      {review.error && <p role="alert">{review.error.message}</p>}
    </section>
  );
}
