"use client";
import { summarize, type Observation } from "@/lib/analytics";
export default function ObservationInsights({
  episodes,
  shifts,
}: {
  episodes: Observation[];
  shifts: { person: string }[];
}) {
  const s = summarize(episodes);
  const workload = new Map<string, number>();
  for (const shift of shifts)
    workload.set(shift.person, (workload.get(shift.person) || 0) + 1);
  function bars(title: string, rows: { label: string; count: number }[]) {
    const max = Math.max(1, ...rows.map((r) => r.count));
    return (
      <section className="card pad">
        <h2>{title}</h2>
        <table className="insightTable">
          <thead>
            <tr>
              <th>Observation</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <td>
                  {r.label}
                  <div className="barTrack">
                    <span style={{ width: (r.count / max) * 100 + "%" }} />
                  </div>
                </td>
                <td>{r.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    );
  }
  return (
    <>
      <p>
        Recorded sample {s.sample} · {s.start || "No start date"} to{" "}
        {s.end || "No end date"}
      </p>
      <div className="lowerGrid">
        {bars("Time of day", s.times)}
        {bars("Recorded outcomes", s.outcomes)}
        {bars("Episodes by date", s.timeline)}
        {bars("Approaches recorded", s.strategies)}
        {bars(
          "Scheduled shifts by caregiver",
          [...workload].map(([label, count]) => ({ label, count })),
        )}
      </div>
    </>
  );
}
