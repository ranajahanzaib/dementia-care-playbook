"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
type Section = { title: string; lines: string[] };
export default function CarePlan({
  name,
  sections,
  onClose,
}: {
  name: string;
  sections: Section[];
  onClose: () => void;
}) {
  const [included, setIncluded] = useState(() => sections.map((s) => s.title)),
    [overflow, setOverflow] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (ref.current)
      setOverflow(ref.current.getBoundingClientRect().height > 890);
  }, [included, sections]);
  const plan = (
    <article className="carePlan" ref={ref}>
      <h1>Family care and preference summary</h1>
      <p>
        {name} · Updated {new Date().toLocaleDateString()}
      </p>
      {sections
        .filter((s) => included.includes(s.title))
        .map((s) => (
          <section key={s.title}>
            <h2>{s.title}</h2>
            {s.lines.map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </section>
        ))}
      <p>
        Family care and preference summary. This is not a medical treatment
        plan.
      </p>
    </article>
  );
  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent className="shell careDialog">
          <DialogTitle>Care summary</DialogTitle>
          <DialogDescription>
            Select the information to include in your printable summary.
          </DialogDescription>
          {sections.map((s) => (
            <label className="checkLabel" key={s.title}>
              <input
                type="checkbox"
                checked={included.includes(s.title)}
                onChange={(e) =>
                  setIncluded((v) =>
                    e.target.checked
                      ? [...v, s.title]
                      : v.filter((x) => x !== s.title),
                  )
                }
              />
              {s.title}
            </label>
          ))}
          {overflow && (
            <p role="alert">
              This summary exceeds one page. Deselect sections or shorten the
              saved text.
            </p>
          )}
          <button
            className="primary"
            disabled={overflow}
            onClick={() => window.print()}
          >
            Print or save as PDF
          </button>
        </DialogContent>
      </Dialog>
      {typeof document !== "undefined" &&
        createPortal(<div className="planMeasure">{plan}</div>, document.body)}
    </>
  );
}
