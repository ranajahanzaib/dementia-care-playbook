"use client";
import { useState } from "react";
const regions = [
  {
    name: "United States",
    number: "911",
    source: "https://www.911.gov/calling-911/",
  },
  {
    name: "United Kingdom",
    number: "999 or 112",
    source:
      "https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers",
  },
  {
    name: "European Union",
    number: "112",
    source: "https://digital-strategy.ec.europa.eu/en/policies/112",
  },
  {
    name: "Australia",
    number: "000",
    source:
      "https://www.healthdirect.gov.au/healthcare-and-services/emergency-and-urgent-care/calling-triple-zero",
  },
];
export default function SafetyAlert({ restart }: { restart: () => void }) {
  const [region, setRegion] = useState("");
  const chosen = regions.find((r) => r.name === region);
  return (
    <div className="alert" role="alert">
      <h3>Get urgent help</h3>
      <p>
        For immediate danger, serious injury, breathing difficulty or a missing
        person, contact local emergency services now. For a sudden change or
        possible illness, seek urgent medical advice. Do not wait to finish this
        guide.
      </p>
      <label>
        Region for emergency number
        <select value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="">Choose a region</option>
          {regions.map((r) => (
            <option key={r.name}>{r.name}</option>
          ))}
        </select>
      </label>
      {chosen && (
        <p>
          Emergency number for {chosen.name} is {chosen.number}.{" "}
          <a href={chosen.source} target="_blank" rel="noreferrer">
            Official information
          </a>
        </p>
      )}
      <button className="outline" onClick={restart}>
        Start safety check again
      </button>
    </div>
  );
}
