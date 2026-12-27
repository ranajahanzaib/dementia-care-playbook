"use client";
import { useState } from "react";
type Episode = {
  id: string;
  scenario: number;
  date: string;
  caregiver: string;
  strategy: string;
  outcome: string;
  notes: string;
};
export default function JournalCalendar({
  episodes,
  labels,
  onSelect,
}: {
  episodes: Episode[];
  labels: string[];
  onSelect: (e: Episode) => void;
}) {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  function move(n: number) {
    setMonth((d) => new Date(d.getFullYear(), d.getMonth() + n, 1));
  }
  return (
    <section aria-label="Episode calendar">
      <div className="sectionHead">
        <button className="outline" onClick={() => move(-1)}>
          Previous month
        </button>
        <h3>
          {month.toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          })}
        </h3>
        <button className="outline" onClick={() => move(1)}>
          Next month
        </button>
      </div>
      <div className="calendarGrid">
        {Array.from({ length: days }, (_, i) => {
          const day = i + 1,
            items = episodes.filter((e) => {
              const d = new Date(e.date);
              return (
                d.getFullYear() === month.getFullYear() &&
                d.getMonth() === month.getMonth() &&
                d.getDate() === day
              );
            });
          return (
            <div key={day}>
              <b>{day}</b>
              {items.map((e) => (
                <button className="link" key={e.id} onClick={() => onSelect(e)}>
                  {labels[e.scenario]}
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
