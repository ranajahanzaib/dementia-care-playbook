"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
export default function InsightChart({
  counts,
}: {
  counts: { name: string; count: number }[];
}) {
  if (!counts.length) return <p>No episodes recorded yet.</p>;
  return (
    <section aria-label="Recorded episodes by scenario">
      <div
        style={{
          width: "100%",
          height: Math.max(180, counts.length * 42 + 40),
        }}
        aria-hidden="true"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={counts}
            layout="vertical"
            margin={{ left: 8, right: 24, top: 12, bottom: 8 }}
          >
            <CartesianGrid stroke="var(--border)" horizontal={false} />
            <XAxis type="number" allowDecimals={false} stroke="var(--muted)" />
            <YAxis
              type="category"
              dataKey="name"
              width={150}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                borderColor: "var(--border)",
                color: "var(--text)",
              }}
            />
            <Bar
              dataKey="count"
              name="Episodes"
              fill="#8BC4B2"
              radius={[0, 5, 5, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details>
        <summary>View data table</summary>
        <table>
          <thead>
            <tr>
              <th>Scenario</th>
              <th>Episodes</th>
            </tr>
          </thead>
          <tbody>
            {counts.map((row) => (
              <tr key={row.name}>
                <td>{row.name}</td>
                <td>{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
