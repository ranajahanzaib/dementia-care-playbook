"use client";
import { Temporal } from "@js-temporal/polyfill";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
type Shift = {
  id: string;
  confirmation: string;
  title: string;
  caregiverId: string | null;
  startsAt: string;
  endsAt: string;
  timezone: string;
};
type Rota = {
  shifts: Shift[];
  people: { userId: string; name: string }[];
  swaps: { id: string; shiftId: string; recipientId: string; status: string }[];
  userId: string;
  role: string;
};
export default function RotaView({ circleId }: { circleId: string }) {
  const client = useQueryClient(),
    key = ["rota", circleId];
  const query = useQuery<Rota>({
    queryKey: key,
    queryFn: async () => {
      const r = await fetch(
        "/api/rota?circleId=" + encodeURIComponent(circleId),
      );
      if (!r.ok) throw Error("Unable to load schedule");
      return r.json();
    },
  });
  const mutation = useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const r = await fetch("/api/rota", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, circleId }),
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error || "Unable to update schedule");
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  const [view, setView] = useState("Agenda"),
    [title, setTitle] = useState(""),
    [start, setStart] = useState(""),
    [end, setEnd] = useState(""),
    [zone, setZone] = useState(
      () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    ),
    [weeks, setWeeks] = useState(1),
    [assignee, setAssignee] = useState(""),
    [swap, setSwap] = useState(""),
    [error, setError] = useState("");
  const data = query.data;
  async function create() {
    try {
      const instant = (v: string) =>
        Temporal.PlainDateTime.from(v)
          .toZonedDateTime(zone, { disambiguation: "reject" })
          .toInstant()
          .toString();
      await mutation.mutateAsync({
        action: "create",
        title,
        start: instant(start),
        end: instant(end),
        zone,
        weeks,
        assignee: assignee || undefined,
      });
      setTitle("");
      setStart("");
      setEnd("");
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check the shift times");
    }
  }
  const dateKey = (v: string, z: string) =>
    Temporal.Instant.from(v).toZonedDateTimeISO(z).toPlainDate().toString();
  const today = Temporal.Now.plainDateISO(zone);
  const first =
    view === "Month"
      ? today.with({ day: 1 })
      : today.subtract({ days: today.dayOfWeek - 1 });
  const days = view === "Month" ? first.daysInMonth : 7;
  const visible = (data?.shifts || [])
    .filter((s) =>
      view === "Unclaimed"
        ? !s.caregiverId
        : view === "Agenda"
          ? true
          : Temporal.PlainDate.compare(dateKey(s.startsAt, zone), first) >= 0 &&
            Temporal.PlainDate.compare(
              dateKey(s.startsAt, zone),
              first.add({ days }),
            ) < 0,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const label = (s: Shift) =>
    new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: s.timezone,
    }).format(new Date(s.startsAt)) +
    " – " +
    new Intl.DateTimeFormat(undefined, {
      timeStyle: "short",
      timeZone: s.timezone,
    }).format(new Date(s.endsAt));
  return (
    <section className="card pad">
      <h2>Care schedule</h2>
      <p>
        <a href={"/api/calendar?circleId=" + encodeURIComponent(circleId)}>
          Export calendar
        </a>
      </p>
      <div className="options" style={{ display: "flex", flexWrap: "wrap" }}>
        {["Agenda", "Week", "Month", "Unclaimed"].map((v) => (
          <button
            key={v}
            className={v === view ? "primary" : "outline"}
            onClick={() => setView(v)}
          >
            {v}
          </button>
        ))}
      </div>
      {query.isPending && <p>Loading schedule…</p>}
      {query.error && <p role="alert">{query.error.message}</p>}
      {(view === "Week" || view === "Month") && (
        <div className="calendarGrid">
          {Array.from({ length: days }, (_, i) => {
            const day = first.add({ days: i });
            return (
              <div key={day.toString()}>
                <b>
                  {day.toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </b>
                {visible
                  .filter((s) => dateKey(s.startsAt, zone) === day.toString())
                  .map((s) => (
                    <p key={s.id}>{s.title}</p>
                  ))}
              </div>
            );
          })}
        </div>
      )}
      {visible.map((s) => (
        <div className="listRow" key={s.id}>
          <div>
            <b>{s.title}</b>
            <small>
              {label(s)} ·{" "}
              {data?.people.find((p) => p.userId === s.caregiverId)?.name ||
                "Unclaimed"}
            </small>
          </div>
          {s.caregiverId === data?.userId && s.confirmation === "pending" && (
            <button
              className="primary"
              onClick={() =>
                mutation.mutate({ action: "confirm", shiftId: s.id })
              }
            >
              Confirm shift
            </button>
          )}
          {!s.caregiverId && (
            <button
              className="outline"
              onClick={() =>
                mutation.mutate({ action: "claim", shiftId: s.id })
              }
            >
              Claim
            </button>
          )}
          {s.caregiverId === data?.userId && (
            <button className="outline" onClick={() => setSwap(s.id)}>
              Request swap
            </button>
          )}
          {swap === s.id && (
            <select
              aria-label="Swap recipient"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  mutation.mutate({
                    action: "swap",
                    shiftId: s.id,
                    recipientId: e.target.value,
                  });
                  setSwap("");
                }
              }}
            >
              <option value="">Choose caregiver</option>
              {data?.people
                .filter((p) => p.userId !== data.userId)
                .map((p) => (
                  <option key={p.userId} value={p.userId}>
                    {p.name}
                  </option>
                ))}
            </select>
          )}
        </div>
      ))}
      {data?.swaps
        .filter((s) => s.status === "pending" && s.recipientId === data.userId)
        .map((s) => (
          <button
            key={s.id}
            className="outline"
            onClick={() =>
              mutation.mutate({ action: "acceptSwap", requestId: s.id })
            }
          >
            Accept shift swap
          </button>
        ))}
      {(mutation.error || error) && (
        <p role="alert">{error || mutation.error?.message}</p>
      )}
      {data && ["owner", "coordinator"].includes(data.role) && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <h3>Add shift</h3>
          <label>
            Responsibility
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Start
            <input
              required
              type="datetime-local"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          <label>
            End
            <input
              required
              type="datetime-local"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>
          <label>
            Time zone
            <input
              required
              value={zone}
              onChange={(e) => setZone(e.target.value)}
            />
          </label>
          <label>
            Repeat weekly for
            <select value={weeks} onChange={(e) => setWeeks(+e.target.value)}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1} week(s)
                </option>
              ))}
            </select>
          </label>
          <label>
            Caregiver
            <select
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            >
              <option value="">Unclaimed</option>
              {data.people.map((p) => (
                <option key={p.userId} value={p.userId}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <button className="primary" disabled={mutation.isPending}>
            Save shift
          </button>
        </form>
      )}
    </section>
  );
}
