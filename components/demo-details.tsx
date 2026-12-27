"use client";
import { useEffect, useState } from "react";
export function DemoProfile() {
  return (
    <section className="card pad">
      <h2>Fictional care profile</h2>
      <h3>Margaret Mitchell</h3>
      <p>Preferred name · Maggie</p>
      <p>Communication · Speak slowly and allow time to respond.</p>
      <p>Routines · Morning tea by the window.</p>
      <p>Activities · Gardening and looking through family photographs.</p>
      <p>Sources of distress · Busy rooms and sudden noise.</p>
      <p>Boundaries · Ask before offering personal care.</p>
      <p>Accessibility · Keep written information large and easy to read.</p>
    </section>
  );
}
export function DemoNotifications() {
  const [read, setRead] = useState<string[]>([]);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        setRead(
          JSON.parse(localStorage.getItem("carecircle-demo-read") || "[]"),
        );
      } catch {}
    });
  }, []);
  const notices = [
    ["shift", "Upcoming shift reminder", "Afternoon support is coming up."],
    ["open", "Unclaimed shift", "Evening routine is open for a caregiver."],
    [
      "handover",
      "Handover reminder",
      "A family handover is awaiting acknowledgement.",
    ],
  ];
  function mark(id: string) {
    const next = [...read, id];
    setRead(next);
    localStorage.setItem("carecircle-demo-read", JSON.stringify(next));
  }
  return (
    <section className="card pad">
      <h2>Fictional notifications</h2>
      {notices.map(([id, title, description]) => (
        <div className="listRow" key={id}>
          <div>
            <b>{title}</b>
            <p>{description}</p>
          </div>
          {read.includes(id) ? (
            <small>Read</small>
          ) : (
            <button className="outline" onClick={() => mark(id)}>
              Mark read
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
export function DemoHandoverHistory() {
  return (
    <>
      <h3>Recent fictional handovers</h3>
      <p>
        Sarah to Daniel · Morning routine and afternoon plans · Acknowledged
      </p>
      <p>
        Emma to Sarah · Evening preferences and upcoming visit · Acknowledged
      </p>
    </>
  );
}
