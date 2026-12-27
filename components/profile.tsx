"use client";
import { approaches } from "@/lib/content";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
const fields = [
  "communication",
  "routines",
  "activities",
  "distress",
  "boundaries",
  "accessibility",
] as const;
type Field = (typeof fields)[number];
type Preferences = Record<Field, string[]> & { excludedStrategies: string[] };
const empty: Preferences = {
  communication: [],
  routines: [],
  activities: [],
  distress: [],
  boundaries: [],
  accessibility: [],
  excludedStrategies: [],
};
export default function Profile({ circleId }: { circleId: string }) {
  const client = useQueryClient();
  const query = useQuery<{
    preferredName: string;
    preferences: Preferences;
  } | null>({
    queryKey: ["profile", circleId],
    queryFn: async () => {
      const r = await fetch(
        "/api/profile?circleId=" + encodeURIComponent(circleId),
      );
      if (!r.ok) throw Error("Could not load profile");
      return r.json();
    },
  });
  const [excluded, setExcluded] = useState<string[]>([]);
  const [name, setName] = useState(""),
    [values, setValues] = useState<Record<Field, string>>({
      communication: "",
      routines: "",
      activities: "",
      distress: "",
      boundaries: "",
      accessibility: "",
    }),
    [editing, setEditing] = useState(false);
  const save = useMutation({
    mutationFn: async () => {
      const prefs = { ...empty, excludedStrategies: excluded };
      for (const f of fields)
        prefs[f] = values[f]
          .split("\n")
          .map((v) => v.trim())
          .filter(Boolean);
      const r = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          circleId,
          preferredName: name,
          preferences: prefs,
        }),
      });
      if (!r.ok) throw Error("Could not save profile");
    },
    onSuccess: () => {
      setEditing(false);
      void client.invalidateQueries({ queryKey: ["profile", circleId] });
    },
  });
  function edit() {
    setName(query.data?.preferredName || "");
    setExcluded(query.data?.preferences.excludedStrategies || []);
    const p = query.data?.preferences || empty;
    setValues(
      Object.fromEntries(
        fields.map((f) => [f, (p[f] || []).join("\n")]),
      ) as Record<Field, string>,
    );
    setEditing(true);
  }
  return (
    <section className="card pad">
      <h2>Care profile</h2>
      {query.data && !editing && (
        <>
          <h3>{query.data.preferredName}</h3>
          {fields.map((f) => (
            <p key={f}>
              <b>{f}</b> ·{" "}
              {query.data?.preferences[f]?.join(", ") || "Not recorded"}
            </p>
          ))}
        </>
      )}
      {!editing ? (
        <button className="outline" onClick={edit}>
          {query.data ? "Edit profile" : "Create care profile"}
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <label>
            Preferred name
            <input
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {fields.map((f) => (
            <label key={f}>
              {f[0].toUpperCase() + f.slice(1)}
              <textarea
                value={values[f]}
                onChange={(e) =>
                  setValues((v) => ({ ...v, [f]: e.target.value }))
                }
              />
            </label>
          ))}
          <fieldset>
            <legend>Approaches to exclude</legend>
            {approaches.map((a) => (
              <label className="checkLabel" key={a.id}>
                <input
                  type="checkbox"
                  checked={excluded.includes(a.id)}
                  onChange={(e) =>
                    setExcluded((v) =>
                      e.target.checked
                        ? [...v, a.id]
                        : v.filter((x) => x !== a.id),
                    )
                  }
                />
                {a.title}
              </label>
            ))}
          </fieldset>
          <button className="primary" disabled={save.isPending}>
            Save profile
          </button>
        </form>
      )}
      {save.error && <p role="alert">{save.error.message}</p>}
    </section>
  );
}
