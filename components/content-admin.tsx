"use client";
import { approaches, resources, scenarios } from "@/lib/content";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
type Version = {
  id: string;
  templateId: string;
  version: number;
  status: string;
  steps: unknown;
};
export function ContentAdmin() {
  const client = useQueryClient();
  const query = useQuery<{ versions: Version[] } | null>({
    queryKey: ["content-admin"],
    queryFn: async () => {
      const r = await fetch("/api/content");
      return r.ok ? r.json() : null;
    },
  });
  const [selected, setSelected] = useState("quiet"),
    [steps, setSteps] = useState(""),
    [scenario, setScenario] = useState("0"),
    [attest, setAttest] = useState(false);
  const mutation = useMutation({
    mutationFn: async ({ method, body }: { method: string; body: unknown }) => {
      const r = await fetch("/api/content", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw Error((await r.json()).error);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ["content-admin"] }),
  });
  if (!query.data) return null;
  return (
    <section className="card pad">
      <h2>Content review</h2>
      <p>
        Only authorized professional reviewers can publish. Record an
        attestation after reviewing the complete version.
      </p>
      {query.data.versions.map((v) => (
        <div className="listRow" key={v.id}>
          <div>
            <b>
              {v.templateId} · Version {v.version}
            </b>
            <small>{v.status}</small>
            {Array.isArray(v.steps) &&
              v.steps.map((s, i) => <p key={i}>{String(s)}</p>)}
          </div>
          {v.status === "draft" && (
            <button
              className="outline"
              onClick={() =>
                mutation.mutate({
                  method: "POST",
                  body: { id: v.id, status: "review-ready" },
                })
              }
            >
              Mark ready
            </button>
          )}
          {v.status === "review-ready" && (
            <button
              className="primary"
              disabled={!attest}
              onClick={() =>
                mutation.mutate({
                  method: "POST",
                  body: { id: v.id, status: "published", attestation: attest },
                })
              }
            >
              Publish reviewed version
            </button>
          )}
          {v.status !== "archived" && (
            <button
              className="outline"
              onClick={() =>
                mutation.mutate({
                  method: "POST",
                  body: { id: v.id, status: "archived" },
                })
              }
            >
              Archive
            </button>
          )}
        </div>
      ))}
      <label className="checkLabel">
        <input
          type="checkbox"
          checked={attest}
          onChange={(e) => setAttest(e.target.checked)}
        />
        I attest that I professionally reviewed the version I publish.
      </label>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate({
            method: "PUT",
            body: {
              templateId: selected,
              steps: steps.split("\n").filter(Boolean),
              scenarioIds: [scenario],
              sourceIds: resources.map((r) => r.id),
            },
          });
        }}
      >
        <h3>Create draft version</h3>
        <label>
          Template
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            {approaches.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Scenario
          <select
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
          >
            {scenarios.map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Steps, one per line
          <textarea
            required
            value={steps}
            onChange={(e) => setSteps(e.target.value)}
          />
        </label>
        <button className="primary">Save draft</button>
      </form>
      {mutation.error && <p role="alert">{mutation.error.message}</p>}
    </section>
  );
}
