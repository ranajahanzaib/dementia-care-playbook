"use client";
import { useState } from "react";
import Profile from "./profile";
export default function Setup({
  circleId,
  navigate,
}: {
  circleId: string;
  navigate: (page: string) => void;
}) {
  const [step, setStep] = useState(0);
  const steps = [
    ["Care profile", "Settings"],
    ["Invite caregivers", "Family circle"],
    ["Weekly schedule", "Care rota"],
    ["Initial playbook", "Care playbook"],
  ];
  function finish() {
    localStorage.setItem("carecircle-setup-" + circleId, "complete");
    navigate("Overview");
  }
  return (
    <section className="card pad">
      <p>
        Set up your circle · Step {step + 1} of {steps.length}
      </p>
      <h2>{steps[step][0]}</h2>
      {step === 0 ? (
        <Profile circleId={circleId} />
      ) : (
        <>
          <p>Open this section to add information, then return to setup.</p>
          <button className="outline" onClick={() => navigate(steps[step][1])}>
            Open {steps[step][0]}
          </button>
        </>
      )}
      <div className="options">
        <button
          className="primary"
          onClick={() =>
            step === steps.length - 1 ? finish() : setStep((s) => s + 1)
          }
        >
          {step === steps.length - 1 ? "Finish setup" : "Continue"}
        </button>
        <button
          className="outline"
          onClick={() => (step ? setStep((s) => s - 1) : finish())}
        >
          {step ? "Back" : "Skip setup"}
        </button>
      </div>
    </section>
  );
}
