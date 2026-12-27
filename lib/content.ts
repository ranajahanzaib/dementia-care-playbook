export const scenarios = [
  "Late afternoon confusion",
  "Reluctance to bathe",
  "Repeated questions",
  "Restlessness and pacing",
  "Verbal agitation",
  "Reluctance to get dressed",
  "Reluctance to eat or drink",
  "Nighttime wakefulness",
  "Wanting to go home",
  "Suspicion or accusations",
  "Distress around unfamiliar people",
  "Reluctance to accept personal care",
];
export const approaches = [
  {
    id: "quiet",
    title: "Create a quieter space",
    text: "If welcome, reduce background noise and offer a familiar, comfortable place.",
  },
  {
    id: "listen",
    title: "Listen and acknowledge",
    text: "Listen without arguing. Acknowledge the feeling and offer reassurance.",
  },
  {
    id: "routine",
    title: "Offer a familiar routine",
    text: "Ask whether a familiar activity or routine would feel comfortable now.",
  },
  {
    id: "choice",
    title: "Offer a simple choice",
    text: "Ask permission and offer two comfortable options. Respect the answer.",
  },
];
export const source =
  "https://www.nia.nih.gov/alzheimers/publication/coping-agitation-and-aggression";
export const outcomes = [
  "Helpful",
  "Somewhat helpful",
  "Not helpful",
  "Situation worsened",
  "Not attempted",
  "Unsure",
] as const;
export function matchStrategy(
  scenario: number,
  context: string,
  excluded: string[],
  unsuccessful: string[],
  helpful: string[],
) {
  const preferred =
    scenario === 2 || scenario === 9
      ? "listen"
      : context === "Noise or changes"
        ? "quiet"
        : [1, 5, 6, 11].includes(scenario)
          ? "choice"
          : "routine";
  return approaches
    .filter((a) => !excluded.includes(a.id) && !unsuccessful.includes(a.id))
    .sort(
      (a, b) =>
        Number(b.id === preferred) - Number(a.id === preferred) ||
        Number(helpful.includes(b.id)) - Number(helpful.includes(a.id)) ||
        a.id.localeCompare(b.id),
    );
}
export const resources = [
  {
    id: "nia",
    organization: "National Institute on Aging",
    title: "Coping With Agitation, Aggression, and Sundowning",
    url: source,
    verified: "2026-12-19",
    status: "source reference",
  },
  {
    id: "nia-behavior",
    organization: "National Institute on Aging",
    title: "Managing Personality and Behavior Changes",
    url: "https://www.nia.nih.gov/health/alzheimers-changes-behavior-and-communication/alzheimers-caregiving-managing-personality-and",
    verified: "2026-12-19",
    status: "source reference",
  },
  {
    id: "nia-communication",
    organization: "National Institute on Aging",
    title: "Communicating With Someone Who Has Alzheimer’s Disease",
    url: "https://www.nia.nih.gov/health/alzheimers-caregiving-changes-communication-skills",
    verified: "2026-12-19",
    status: "source reference",
  },
  {
    id: "repetition",
    organization: "Alzheimer’s Association",
    title: "Repetition",
    url: "https://www.alz.org/help-support/caregiving/stages-behaviors/repetition",
    verified: "2026-12-19",
    status: "source reference",
  },
  {
    id: "washing",
    organization: "Alzheimer’s Society",
    title: "How does dementia affect washing and dressing?",
    url: "https://www.alzheimers.org.uk/get-support/living-with-dementia/washing-dressing",
    verified: "2026-12-19",
    status: "source reference",
  },
  {
    id: "sleep",
    organization: "National Institute on Aging",
    title: "Managing Sleep Problems in Alzheimer’s Disease",
    url: "https://www.nia.nih.gov/health/sleep/managing-sleep-problems-alzheimers-disease",
    verified: "2026-12-19",
    status: "source reference",
  },
  {
    id: "research",
    organization: "UC Davis",
    title: "WeCareAdvisor research overview",
    url: "https://health.ucdavis.edu/chpr/news/headlines/app-helps-caregivers-manage-dementia-related-behavioral-symptoms-improves-well-being/2026/08",
    verified: "2026-12-19",
    status: "research reference",
  },
];
const details = [
  [
    "Confusion or distress as the day draws to a close.",
    "Changing light, noise, or a disrupted routine",
    "sleep",
  ],
  [
    "The person does not want to wash or bathe now.",
    "Privacy, temperature, or an unfamiliar bathing routine",
    "washing",
  ],
  [
    "The same question is asked several times.",
    "A concern, a change in plans, or difficulty hearing",
    "repetition",
  ],
  [
    "The person is walking back and forth or seems unable to settle.",
    "A change in activity, comfort, or surroundings",
    "nia-behavior",
  ],
  [
    "The person speaks loudly or expresses frustration.",
    "A difficult interaction, noise, or discomfort",
    "nia",
  ],
  [
    "The person is reluctant to change clothing.",
    "Comfort, familiar clothing, or personal boundaries",
    "washing",
  ],
  [
    "The person is reluctant to eat or drink.",
    "Preferences, surroundings, or difficulty managing the meal",
    "nia-behavior",
  ],
  [
    "The person is awake during the night.",
    "A changed sleep routine, noise, or discomfort",
    "sleep",
  ],
  [
    "The person says they want to leave or go home.",
    "A familiar place, person, or feeling of uncertainty",
    "nia-behavior",
  ],
  [
    "The person expresses suspicion or makes an accusation.",
    "A misplaced item, worry, or misunderstanding",
    "nia-behavior",
  ],
  [
    "The person appears uncomfortable around someone unfamiliar.",
    "A new visitor, introductions, or a busy room",
    "nia-communication",
  ],
  [
    "The person does not want help with personal care.",
    "Privacy, consent, or the caregiver’s familiarity",
    "washing",
  ],
];
export const scenarioContent = scenarios.map((title, id) => ({
  id,
  title,
  version: "1",
  reviewStatus: "draft" as const,
  reviewer: null,
  description: details[id][0],
  questions: [
    "What is happening?",
    "What happened immediately before?",
    "Is there an obvious source of discomfort?",
    "What have you tried and how did they respond?",
  ],
  context: [details[id][1]],
  approaches: approaches.map((a) => a.id),
  avoid: ["Arguing or blaming", "Forcing care or restricting food or fluids"],
  escalation: [
    "Immediate danger or breathing difficulty: contact emergency services",
    "Sudden unusual changes: seek urgent medical advice",
  ],
  sourceIds: [details[id][2], "nia-behavior"],
}));
