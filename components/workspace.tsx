"use client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { authClient } from "@/lib/auth-client";
import {
  approaches,
  matchStrategy,
  outcomes,
  resources,
  scenarios,
  source,
} from "@/lib/content";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  ClipboardList,
  Clock,
  HeartHandshake,
  LayoutDashboard,
  Leaf,
  Library,
  Menu,
  MessageCircle,
  Moon,
  NotebookPen,
  Plus,
  Printer,
  Settings,
  ShieldCheck,
  Sun,
  UsersRound,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import Availability from "./availability";
import CarePlan from "./care-plan";
import { ContentAdmin } from "./content-admin";
import {
  DemoHandoverHistory,
  DemoNotifications,
  DemoProfile,
} from "./demo-details";
import Handover from "./handover";
import InsightChart from "./insight-chart";
import JournalCalendar from "./journal-calendar";
import MemberAdmin from "./members";
import ObservationInsights from "./observation-insights";
import Playbook from "./playbook";
import Preferences from "./preferences";
import Profile from "./profile";
import RotaView from "./rota";
import SafetyAlert from "./safety-alert";
import Setup from "./setup";
import ShareSummary from "./share-summary";
const nav = [
  ["Overview", LayoutDashboard],
  ["Get help now", HeartHandshake],
  ["Care playbook", BookOpen],
  ["Episode journal", NotebookPen],
  ["Family circle", UsersRound],
  ["Care rota", CalendarDays],
  ["Insights", ChartNoAxesCombined],
  ["Care handover", ClipboardList],
  ["Resources", Library],
  ["Settings", Settings],
] as const;
type Episode = {
  id: string;
  scenario: number;
  date: string;
  caregiver: string;
  strategy: string;
  outcome: string;
  notes: string;
  context?: string;
};
const names = [
  "Sarah Mitchell",
  "Daniel Mitchell",
  "Emma Mitchell",
  "James Mitchell",
  "Olivia Reed",
];
const initial: Episode[] = [
  {
    id: "1",
    scenario: 2,
    date: new Date(Date.now() - 3600000 * 2).toISOString(),
    caregiver: names[0],
    strategy: "Listen and acknowledge",
    outcome: "Helpful",
    notes: "A calm conversation helped.",
  },
  {
    id: "2",
    scenario: 0,
    date: new Date(Date.now() - 86400000).toISOString(),
    caregiver: names[1],
    strategy: "Create a quieter space",
    outcome: "Helpful",
    notes: "Turned down the television.",
  },
  {
    id: "3",
    scenario: 3,
    date: new Date(Date.now() - 172800000).toISOString(),
    caregiver: names[2],
    strategy: "Offer a familiar routine",
    outcome: "Somewhat helpful",
    notes: "Enjoyed looking at photos.",
  },
];
const history: Episode[] = Array.from({ length: 56 }, (_, i) => ({
  id: "history-" + i,
  scenario: (i * 5 + 3) % 12,
  date: new Date(Date.now() - (i + 3) * 86400000).toISOString(),
  caregiver: names[i % 5],
  strategy: approaches[i % 4].title,
  outcome: outcomes[i % 6],
  notes: "Fictional observation for the demo.",
}));
const defaults = {
  episodes: [...initial, ...history],
  entries: [
    {
      title: "A quieter evening routine",
      text: "Prefers softer lighting and familiar music in the evening.",
    },
    {
      title: "Allow time to respond",
      text: "Speak slowly and leave space for a response.",
    },
  ],
  shifts: [
    { title: "Morning companionship", person: names[0], time: "08:00 – 12:00" },
    { title: "Afternoon support", person: names[1], time: "12:00 – 16:00" },
    { title: "Evening routine", person: "Unclaimed", time: "16:00 – 20:00" },
  ],
  handover: false,
};
type Data = typeof defaults;
export default function Workspace() {
  const [page, setPage] = useState("Overview"),
    [data, setData] = useState<Data>(defaults),
    [ready, setReady] = useState(false),
    [light, setLight] = useState(false),
    [step, setStep] = useState(-1),
    [scenario, setScenario] = useState(0),
    [context, setContext] = useState("Not sure"),
    [need, setNeed] = useState("Not sure"),
    [tried, setTried] = useState("Not sure"),
    [urgent, setUrgent] = useState(false),
    [modal, setModal] = useState(""),
    [input, setInput] = useState(""),
    [outcome, setOutcome] = useState("Unsure"),
    [search, setSearch] = useState(""),
    [menu, setMenu] = useState(false);
  const [circleId, setCircleId] = useState(""),
    [accountName, setAccountName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const s = localStorage.getItem("carecircle-demo");
        if (s) setData(JSON.parse(s));
        setLight(localStorage.getItem("carecircle-theme") === "light");
      } catch {}
      setReady(true);
    });
  }, []);
  useEffect(() => {
    if (ready && !circleId)
      localStorage.setItem("carecircle-demo", JSON.stringify(data));
  }, [data, ready, circleId]);
  const [memberNames, setMemberNames] = useState<string[]>([]),
    [circleList, setCircleList] = useState<{ id: string; name: string }[]>([]),
    [newCircle, setNewCircle] = useState("");
  function go(p: string) {
    setPage(p);
    setMenu(false);
    setModal("");
    if (p === "Get help now") {
      setStep(0);
      setUrgent(false);
      setGuidedId(crypto.randomUUID());
      setGuidedNotes(["", "", "", ""]);
      setContext("Not sure");
      setNeed("Not sure");
      setTried("Not sure");
    }
  }
  async function authenticate(register: boolean) {
    setError("");
    const result = register
      ? await authClient.signUp.email({
          email,
          password,
          name: accountName,
          callbackURL: "/",
        })
      : await authClient.signIn.email({ email, password });
    if (result.error) {
      setError(result.error.message || "Unable to sign in");
      return;
    }
    if (!result.data?.token && !result.data?.user?.emailVerified && register) {
      setError("Check your email to verify your account, then sign in.");
      return;
    }
    const response = await fetch("/api/workspace");
    if (!response.ok) {
      setError("Workspace unavailable");
      return;
    }
    const resultData = await response.json();
    setAccountName(resultData.user.name);
    setMemberNames(resultData.members || []);
    setCircleList(resultData.circles);
    if (resultData.circles.length) {
      setCircleId(resultData.circles[0].id);
      setData(resultData.circles[0].data);
    } else {
      const created = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initial: true,
          name: resultData.user.name + "’s circle",
          data: { episodes: [], entries: [], shifts: [], handover: false },
        }),
      });
      if (!created.ok) {
        setError("Could not create circle");
        return;
      }
      const createdId = (await created.json()).id;
      setCircleId(createdId);
      setCircleList([
        { id: createdId, name: resultData.user.name + "’s circle" },
      ]);
      setData({ episodes: [], entries: [], shifts: [], handover: false });
    }
    setModal("");
    setPassword("");
    setPage(resultData.circles.length ? "Overview" : "Set up care circle");
  }
  const bootstrap = useQuery({
    queryKey: ["initial-workspace"],
    queryFn: async () => {
      const r = await fetch("/api/workspace");
      if (!r.ok) return null;
      const w = await r.json();
      if (!w.circles.length) {
        const created = await fetch("/api/workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            initial: true,
            name: w.user.name + "’s circle",
          }),
        });
        if (created.ok) {
          const fresh = await fetch("/api/workspace");
          if (fresh.ok) return fresh.json();
        }
      }
      return w;
    },
    staleTime: Infinity,
    refetchOnMount: false,
  });
  useEffect(() => {
    const w = bootstrap.data;
    if (w?.circles?.length)
      queueMicrotask(() => {
        setCircleId(w.circles[0].id);
        setCircleList(w.circles);
        setAccountName(w.user.name);
        setMemberNames(w.members || []);
        setData(w.circles[0].data);
        setPage("Overview");
      });
  }, [bootstrap.data]);
  const queryClient = useQueryClient();
  const records = useQuery<{
    episodes: {
      id: string;
      scenarioId: string;
      occurredAt: string;
      caregiverName: string;
      strategy: string;
      outcome: string;
      notes: string;
      context: string;
    }[];
    entries: { id: string; title: string; body: string; status: string }[];
  }>({
    queryKey: ["records", circleId],
    enabled: !!circleId,
    queryFn: async () => {
      const r = await fetch(
        "/api/records?circleId=" + encodeURIComponent(circleId),
      );
      if (!r.ok) throw Error("Unable to load records");
      return r.json();
    },
  });
  const profile = useQuery<{
    preferredName: string;
    preferences: Record<string, string[]>;
  } | null>({
    queryKey: ["profile", circleId],
    enabled: !!circleId,
    queryFn: async () => {
      const r = await fetch(
        "/api/profile?circleId=" + encodeURIComponent(circleId),
      );
      return r.ok ? r.json() : null;
    },
  });
  const rota = useQuery<{
    shifts: {
      id: string;
      title: string;
      caregiverId: string | null;
      startsAt: string;
      endsAt: string;
      timezone: string;
    }[];
    people: { userId: string; name: string }[];
  }>({
    queryKey: ["rota", circleId],
    enabled: !!circleId,
    queryFn: async () => {
      const r = await fetch(
        "/api/rota?circleId=" + encodeURIComponent(circleId),
      );
      if (!r.ok) throw Error("Unable to load schedule");
      return r.json();
    },
  });
  const viewData: Data = circleId
    ? {
        episodes: (records.data?.episodes || []).map((e) => ({
          id: e.id,
          scenario: Number(e.scenarioId),
          date: e.occurredAt,
          caregiver: e.caregiverName,
          strategy: e.strategy,
          outcome: e.outcome,
          notes: e.notes,
          context: e.context,
        })),
        entries: (records.data?.entries || [])
          .filter((e) => e.status !== "archived")
          .map((e) => ({ title: e.title, text: e.body })),
        shifts: (rota.data?.shifts || []).map((s) => ({
          title: s.title,
          person:
            rota.data?.people.find((p) => p.userId === s.caregiverId)?.name ||
            "Unclaimed",
          time: new Date(s.startsAt).toLocaleString(undefined, {
            timeZone: s.timezone,
          }),
        })),
        handover: false,
      }
    : data;
  async function saveRecord(body: Record<string, unknown>) {
    const r = await fetch("/api/records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, circleId }),
    });
    const result = await r.json();
    if (!r.ok) {
      setError(result.error || "Could not save record");
      return false;
    }
    await queryClient.invalidateQueries({ queryKey: ["records", circleId] });
    setError("");
    return true;
  }
  const [resourceSearch, setResourceSearch] = useState("");
  const [filterScenario, setFilterScenario] = useState("all"),
    [filterOutcome, setFilterOutcome] = useState("all"),
    [filterCaregiver, setFilterCaregiver] = useState("all"),
    [journalView, setJournalView] = useState("List");
  const [editingId, setEditingId] = useState(""),
    [recordStrategy, setRecordStrategy] = useState(""),
    [recordDate, setRecordDate] = useState(""),
    [recordContext, setRecordContext] = useState("");
  const history = useQuery<
    {
      snapshot: { notes: string; strategy: string; outcome: string };
      createdAt: string;
    }[]
  >({
    queryKey: ["episode-history", circleId, editingId],
    enabled: !!circleId && !!editingId && modal === "episode",
    queryFn: async () => {
      const r = await fetch(
        "/api/records?circleId=" +
          encodeURIComponent(circleId) +
          "&history=" +
          encodeURIComponent(editingId),
      );
      return r.ok ? r.json() : [];
    },
  });
  const [now] = useState(() => Date.now());
  const [guidedId, setGuidedId] = useState(""),
    [guidedNotes, setGuidedNotes] = useState<string[]>(["", "", "", ""]);
  const guidance = useQuery<{
    kind: string;
    sources?: {
      id: string;
      title: string;
      url: string;
      organization: string;
    }[];
    primary?: { id: string; steps: string[]; sourceIds: string[] };
    alternative?: { steps: string[] } | null;
  }>({
    queryKey: ["guidance", circleId, guidedId, scenario, context, need, tried],
    enabled: !!circleId && step === 5 && page === "Get help now",
    queryFn: async () => {
      const unsuccessful = viewData.episodes
        .filter(
          (e) =>
            e.scenario === scenario &&
            ["Not helpful", "Situation worsened"].includes(e.outcome),
        )
        .map((e) => approaches.find((a) => a.title === e.strategy)?.id)
        .filter(Boolean);
      const helpful = viewData.episodes
        .filter((e) => e.scenario === scenario && e.outcome === "Helpful")
        .map((e) => approaches.find((a) => a.title === e.strategy)?.id)
        .filter(Boolean);
      const r = await fetch("/api/guidance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          circleId,
          sessionId: guidedId || undefined,
          notes: guidedNotes,
          urgent: false,
          scenario: scenario < 0 ? null : String(scenario),
          context,
          need,
          tried,
          excluded: [],
          unsuccessful,
          helpful,
        }),
      });
      if (!r.ok) throw Error("Guidance unavailable");
      return r.json();
    },
  });
  const selected = matchStrategy(scenario, context, [], [], [])[0];
  const [inviteEmail, setInviteEmail] = useState(""),
    [inviteRole, setInviteRole] = useState("caregiver"),
    [inviteLink, setInviteLink] = useState(""),
    [inviteToken, setInviteToken] = useState("");
  async function invitation(action: "invite" | "accept") {
    setError("");
    const r = await fetch("/api/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        action === "invite"
          ? { action, circleId, email: inviteEmail, role: inviteRole }
          : { action, token: inviteToken },
      ),
    });
    const result = await r.json();
    if (!r.ok) {
      setError(
        "Invitation could not be completed. Check the address, account and expiry.",
      );
      return;
    }
    if (action === "invite") {
      setInviteLink(result.token);
      void queryClient.invalidateQueries({
        queryKey: ["member-admin", circleId],
      });
    } else {
      setModal("");
      setInviteToken("");
      const w = await (await fetch("/api/workspace")).json();
      if (w.circles?.length) {
        setCircleList(w.circles);
        setCircleId(
          w.circles.find((c: { id: string }) => c.id !== circleId)?.id ||
            w.circles[0].id,
        );
        setData(w.circles[0].data);
      }
      go("Overview");
    }
  }
  function openEpisode(e?: Episode) {
    setEditingId(e?.id || "");
    setScenario(
      e?.scenario ?? (page === "Get help now" ? Math.max(0, scenario) : 0),
    );
    setOutcome(e?.outcome || "Unsure");
    setInput(e?.notes || "");
    setRecordStrategy(e?.strategy || guidance.data?.primary?.id || "");
    setRecordContext(
      e?.context ||
        (page === "Get help now" && context !== "Not sure" ? context : ""),
    );
    const d = e ? new Date(e.date) : new Date();
    setRecordDate(
      new Date(d.getTime() - d.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16),
    );
    setModal("episode");
  }
  async function saveEpisode() {
    if (circleId) {
      if (
        !(await saveRecord({
          kind: "episode",
          id: editingId || undefined,
          scenario: Math.max(0, scenario),
          date: new Date(recordDate || now).toISOString(),
          caregiver: accountName,
          strategy: recordStrategy,
          outcome,
          notes: input,
          context: recordContext,
        }))
      )
        return;
      setModal("");
      setInput("");
      go("Episode journal");
      return;
    }
    const id = crypto.randomUUID(),
      date = new Date().toISOString();
    setData((d) => ({
      ...d,
      episodes: [
        {
          id,
          scenario,
          date,
          caregiver: circleId ? accountName : names[0],
          strategy: selected.title,
          outcome,
          notes: input,
        },
        ...d.episodes,
      ],
    }));
    setModal("");
    setInput("");
    go("Episode journal");
  }
  const heading = page === "Overview" ? "Care overview" : page;
  const filteredEpisodes = viewData.episodes.filter(
    (e) =>
      (filterScenario === "all" || e.scenario === +filterScenario) &&
      (filterOutcome === "all" || e.outcome === filterOutcome) &&
      (filterCaregiver === "all" || e.caregiver === filterCaregiver) &&
      (scenarios[e.scenario] + e.caregiver + e.strategy + e.outcome)
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  if (!ready)
    return (
      <main aria-busy="true">
        <p>Loading care workspace…</p>
      </main>
    );
  return (
    <div className={"shell " + (light ? "light" : "")}>
      <aside className={menu ? "sidebar open" : "sidebar"}>
        <div className="brand">
          <span className="brandmark">
            <HeartHandshake size={25} />
          </span>
          <div>
            CareCircle<small>PLAYBOOK</small>
          </div>
        </div>
        <div className="sideLabel">WORKSPACE</div>
        <nav>
          {nav.map(([label, Icon], i) => (
            <button
              key={label}
              className={page === label ? "active" : ""}
              onClick={() => go(label)}
            >
              <Icon size={20} />
              <span>{label}</span>
              {i === 1 && <i />}
            </button>
          ))}
        </nav>
        <div className="sideBottom">
          <div className="avatar">SM</div>
          <div>
            <b>{circleId ? accountName : "Sarah Mitchell"}</b>
            <small>
              {circleId ? "Private workspace" : "Circle owner · Demo"}
            </small>
          </div>
        </div>
      </aside>
      <main>
        <header>
          <button
            className="mobileMenu"
            onClick={() => setMenu(!menu)}
            aria-label="Toggle navigation"
          >
            <Menu />
          </button>
          <div className="crumb">
            Care circle <ChevronRight size={15} />{" "}
            <b>
              {circleId
                ? circleList.find((c) => c.id === circleId)?.name ||
                  "Care circle"
                : "Mitchell family"}
            </b>
          </div>
          <div className="headerActions">
            <span className="demo">
              {circleId ? "Private workspace" : "Fictional demo"}
            </span>
            <button
              aria-label="Toggle color theme"
              className="iconBtn"
              onClick={() => {
                setLight(!light);
                localStorage.setItem(
                  "carecircle-theme",
                  !light ? "light" : "dark",
                );
              }}
            >
              {light ? <Moon size={19} /> : <Sun size={19} />}
            </button>
            <button
              className="avatar"
              onClick={() => go("Settings")}
              aria-label="Account settings"
            >
              SM
            </button>
          </div>
        </header>
        <div className="content">
          <div className="pageTitle">
            <div>
              <div className="eyebrow">
                <span className="dot" /> FAMILY WORKSPACE
              </div>
              <h1>{heading}</h1>
              <p>
                {page === "Overview"
                  ? "A shared view of today’s care, notes and next steps."
                  : "Mitchell family care circle"}
              </p>
            </div>
            {page === "Overview" && (
              <button className="outline" onClick={() => go("Care handover")}>
                <ClipboardList size={18} /> View handover
              </button>
            )}
          </div>
          {page === "Set up care circle" && circleId && (
            <Setup circleId={circleId} navigate={go} />
          )}
          {page === "Overview" && circleId && (
            <button
              className="outline"
              onClick={() => go("Set up care circle")}
            >
              Set up care circle
            </button>
          )}
          {page === "Overview" && (
            <>
              <section className="hero">
                <div className="heroArt" aria-hidden="true">
                  <div className="orbit o1" />
                  <div className="orbit o2" />
                  <div className="orbit o3" />
                  <HeartHandshake size={46} />
                </div>
                <div className="heroIcon">
                  <HeartHandshake size={23} />
                </div>
                <div className="eyebrow">GUIDED SUPPORT</div>
                <h2>Something is happening right now</h2>
                <p>
                  Take a breath. Work through four simple questions to find a
                  supportive approach to consider.
                </p>
                <button className="primary" onClick={() => go("Get help now")}>
                  Get help now <ArrowRight size={19} />
                </button>
              </section>
              <div className="sectionHead">
                <div>
                  <div className="eyebrow">CARE COORDINATION</div>
                  <h2>Today’s care</h2>
                </div>
                <button className="link" onClick={() => go("Care rota")}>
                  Open rota <ArrowRight size={17} />
                </button>
              </div>
              <div className="shiftGrid">
                {viewData.shifts.map((s, i) => (
                  <div className="card shift" key={i}>
                    <div className="shiftTop">
                      <span className={"miniIcon m" + i}>
                        {i === 0 ? (
                          <Sun size={20} />
                        ) : i === 1 ? (
                          <UsersRound size={20} />
                        ) : (
                          <Clock size={20} />
                        )}
                      </span>
                      <span
                        className={
                          "status " + (s.person === "Unclaimed" ? "warn" : "")
                        }
                      >
                        {s.person === "Unclaimed"
                          ? "○ Open"
                          : i === 0
                            ? "● Current"
                            : "○ Upcoming"}
                      </span>
                    </div>
                    <h3>{s.title}</h3>
                    <p>
                      <Clock size={15} /> {s.time}
                    </p>
                    <div className="shiftPerson">
                      {s.person === "Unclaimed" ? (
                        <span className="tiny">+</span>
                      ) : (
                        <span className="tiny">
                          {s.person
                            .split(" ")
                            .map((x) => x[0])
                            .join("")}
                        </span>
                      )}
                      {s.person}
                    </div>
                  </div>
                ))}
              </div>
              <div className="lowerGrid">
                <section>
                  <div className="sectionHead">
                    <h2>Helpful approaches</h2>
                    <button
                      className="link"
                      onClick={() => go("Care playbook")}
                    >
                      Playbook <ArrowRight size={16} />
                    </button>
                  </div>
                  <div className="card listCard">
                    {viewData.episodes
                      .filter((e) => e.outcome === "Helpful")
                      .slice(0, 3)
                      .map((e) => (
                        <div className="listRow" key={e.id}>
                          <span className="miniIcon">
                            <Leaf size={19} />
                          </span>
                          <div>
                            <b>{e.strategy}</b>
                            <small>
                              Family observation · {scenarios[e.scenario]}
                            </small>
                          </div>
                        </div>
                      ))}
                  </div>
                </section>
                <section>
                  <div className="sectionHead">
                    <h2>Recent episodes</h2>
                    <button
                      className="link"
                      onClick={() => go("Episode journal")}
                    >
                      Journal <ArrowRight size={16} />
                    </button>
                  </div>
                  <div className="card listCard">
                    {viewData.episodes.slice(0, 3).map((e) => (
                      <div className="listRow" key={e.id}>
                        <span className="miniIcon m1">
                          <MessageCircle size={19} />
                        </span>
                        <div>
                          <b>{scenarios[e.scenario]}</b>
                          <small>
                            {new Date(e.date).toLocaleString()} · {e.caregiver}{" "}
                            · {e.strategy} · {e.outcome}
                          </small>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
              <div className="lowerGrid">
                <section className="card pad">
                  <h2>Weekly patterns</h2>
                  <p>
                    {
                      viewData.episodes.filter(
                        (e) => now - Date.parse(e.date) < 604800000,
                      ).length
                    }{" "}
                    episodes recorded in the last 7 days.
                  </p>
                  <button className="link" onClick={() => go("Insights")}>
                    View insights <ArrowRight size={16} />
                  </button>
                </section>
                <section className="card pad">
                  <h2>Family activity</h2>
                  <p>
                    Latest observation:{" "}
                    {viewData.entries[0]?.title || "No notes yet"}
                  </p>
                  <button className="link" onClick={() => go("Family circle")}>
                    Family circle <ArrowRight size={16} />
                  </button>
                </section>
              </div>
            </>
          )}
          {page === "Get help now" && (
            <section className="card pad workflow">
              {step === 0 ? (
                <>
                  <ShieldCheck />
                  <h2>First, check safety</h2>
                  <p>
                    Is anyone in immediate danger, seriously injured, missing,
                    having trouble breathing, or showing a sudden unusual
                    change?
                  </p>
                  <button className="outline" onClick={() => setUrgent(true)}>
                    Yes or I’m concerned
                  </button>
                  {!urgent && (
                    <button
                      className="primary"
                      onClick={() => {
                        setUrgent(false);
                        setStep(1);
                      }}
                    >
                      No immediate concern <ArrowRight size={18} />
                    </button>
                  )}
                  {urgent && <SafetyAlert restart={() => setUrgent(false)} />}
                </>
              ) : step === 5 && circleId ? (
                <>
                  {guidance.isPending ? (
                    <p>Checking available guidance…</p>
                  ) : guidance.data?.kind === "options" &&
                    guidance.data.primary ? (
                    <>
                      <h2>Approach to consider</h2>
                      {guidance.data.primary.steps.map((text, i) => (
                        <p key={i}>{text}</p>
                      ))}
                      <p>
                        Selected for the recorded scenario and context. Stop if
                        the person is uncomfortable.
                      </p>
                      {profile.data &&
                        Object.entries(profile.data.preferences)
                          .filter(
                            ([key, values]) =>
                              key !== "excludedStrategies" && values.length > 0,
                          )
                          .map(([key, values]) => (
                            <p key={key}>
                              <b>Family {key}</b> · {values.join(", ")}
                            </p>
                          ))}
                      {guidance.data.sources?.map((s) => (
                        <p key={s.id}>
                          <a href={s.url} target="_blank" rel="noreferrer">
                            {s.organization} · {s.title}
                          </a>
                        </p>
                      ))}
                      {guidance.data.alternative && (
                        <details>
                          <summary>Alternative</summary>
                          {guidance.data.alternative.steps.map((text, i) => (
                            <p key={i}>{text}</p>
                          ))}
                        </details>
                      )}
                    </>
                  ) : (
                    <>
                      <h2>Guidance unavailable</h2>
                      <p>
                        No suitable published approach is available. Contact a
                        care professional for advice suited to this situation.
                      </p>
                    </>
                  )}
                  <button className="primary" onClick={() => openEpisode()}>
                    Record observations
                  </button>
                </>
              ) : step === 5 && scenario < 0 ? (
                <>
                  <h2>More information needed</h2>
                  <p>
                    There is not enough information to suggest an approach. Seek
                    support from a care professional if concerned.
                  </p>
                  <button className="primary" onClick={() => openEpisode()}>
                    Record outcome
                  </button>
                </>
              ) : step === 5 ? (
                <>
                  <h2>Approach to consider</h2>
                  <h3>{selected.title}</h3>
                  <p>{selected.text}</p>
                  <p>
                    Consider this draft educational approach if it fits the
                    person’s preferences. Stop if it causes distress.
                  </p>
                  <p>
                    Alternative:{" "}
                    {matchStrategy(scenario, context, [], [], [])[1]?.title}
                  </p>
                  <a href={source} target="_blank" rel="noreferrer">
                    National Institute on Aging resource ↗
                  </a>
                  <button className="primary" onClick={() => openEpisode()}>
                    Record outcome
                  </button>
                </>
              ) : (
                <>
                  <div className="eyebrow">QUESTION {step} OF 4</div>
                  <h2>
                    {
                      [
                        "",
                        "What is happening?",
                        "What happened just before?",
                        "Is there an obvious source of discomfort?",
                        "What have you tried and how did they respond?",
                      ][step]
                    }
                  </h2>
                  <label>
                    Optional observation
                    <textarea
                      maxLength={1000}
                      value={guidedNotes[step - 1] || ""}
                      onChange={(e) =>
                        setGuidedNotes((v) =>
                          v.map((n, i) =>
                            i === step - 1 ? e.target.value : n,
                          ),
                        )
                      }
                    />
                  </label>
                  <div className="options">
                    {(step === 1
                      ? [...scenarios, "Not sure"]
                      : step === 2
                        ? [
                            "Noise or changes",
                            "A routine changed",
                            "Communication",
                            "Not sure",
                          ]
                        : step === 3
                          ? [
                              "Hunger or thirst",
                              "Temperature or clothing",
                              "Need for rest",
                              "Not sure",
                            ]
                          : [
                              "A quiet space helped",
                              "Reassurance helped",
                              "A familiar activity helped",
                              "It did not help",
                              "Not attempted",
                              "Not sure",
                            ]
                    ).map((v, i) => (
                      <button
                        key={v}
                        className="outline"
                        onClick={() => {
                          if (step === 1) setScenario(i === 12 ? -1 : i);
                          if (step === 2) setContext(v);
                          if (step === 3) setNeed(v);
                          if (step === 4) setTried(v);
                          setStep(step + 1);
                        }}
                      >
                        {v}
                        <ChevronRight size={16} />
                      </button>
                    ))}
                  </div>
                  <button className="link" onClick={() => setStep(step - 1)}>
                    Back
                  </button>
                </>
              )}
            </section>
          )}
          {page === "Episode journal" && (
            <section className="card pad">
              <div className="sectionHead">
                <h2>Episode timeline</h2>
                <button className="primary" onClick={() => openEpisode()}>
                  <Plus size={18} /> Add episode
                </button>
              </div>
              <div className="options">
                <label>
                  View
                  <select
                    value={journalView}
                    onChange={(e) => setJournalView(e.target.value)}
                  >
                    <option>List</option>
                    <option>Calendar</option>
                  </select>
                </label>
                <label>
                  Scenario filter
                  <select
                    value={filterScenario}
                    onChange={(e) => setFilterScenario(e.target.value)}
                  >
                    <option value="all">All scenarios</option>
                    {scenarios.map((s, i) => (
                      <option value={i} key={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Outcome filter
                  <select
                    value={filterOutcome}
                    onChange={(e) => setFilterOutcome(e.target.value)}
                  >
                    <option value="all">All outcomes</option>
                    {outcomes.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Caregiver filter
                  <select
                    value={filterCaregiver}
                    onChange={(e) => setFilterCaregiver(e.target.value)}
                  >
                    <option value="all">All caregivers</option>
                    {Array.from(
                      new Set(viewData.episodes.map((e) => e.caregiver)),
                    ).map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              </div>
              <input
                aria-label="Search episodes"
                placeholder="Search episodes"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {journalView === "Calendar" && (
                <JournalCalendar
                  episodes={filteredEpisodes}
                  labels={scenarios}
                  onSelect={openEpisode}
                />
              )}
              {(journalView === "Calendar" ? [] : filteredEpisodes).map((e) => (
                <div className="listRow" key={e.id}>
                  <div>
                    {journalView === "Calendar" && (
                      <strong>{new Date(e.date).toLocaleDateString()}</strong>
                    )}
                    <b>{scenarios[e.scenario]}</b>
                    <small>
                      {new Date(e.date).toLocaleString()} · {e.caregiver} ·{" "}
                      {e.strategy} · {e.outcome}
                    </small>
                    <p>{e.notes}</p>
                  </div>
                  <button className="outline" onClick={() => openEpisode(e)}>
                    Edit
                  </button>
                </div>
              ))}
              <button
                className="outline"
                onClick={() => {
                  const csv = [
                    "Scenario,Date,Caregiver,Strategy,Outcome",
                    ...viewData.episodes.map((e) =>
                      [
                        scenarios[e.scenario],
                        e.date,
                        e.caregiver,
                        e.strategy,
                        e.outcome,
                      ]
                        .map((v) => '"' + v.replaceAll('"', '""') + '"')
                        .join(","),
                    ),
                  ].join("\n");
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(
                    new Blob([csv], { type: "text/csv" }),
                  );
                  a.download = "episodes.csv";
                  a.click();
                  URL.revokeObjectURL(a.href);
                }}
              >
                Export CSV
              </button>
            </section>
          )}
          {page === "Care playbook" && circleId && (
            <Playbook circleId={circleId} onPlan={() => setModal("plan")} />
          )}
          {page === "Care playbook" && !circleId && (
            <section className="card pad">
              <div className="sectionHead">
                <h2>Family preferences</h2>
                <button className="primary" onClick={() => setModal("entry")}>
                  <Plus size={18} /> Add observation
                </button>
              </div>
              {viewData.entries.map((e, i) => (
                <div className="listRow" key={i}>
                  <span className="miniIcon">
                    <BookOpen size={19} />
                  </span>
                  <div>
                    <b>{e.title}</b>
                    <p>{e.text}</p>
                    <small>Family observation</small>
                  </div>
                </div>
              ))}
              <button className="outline" onClick={() => setModal("plan")}>
                <Printer size={18} /> Care summary
              </button>
            </section>
          )}
          {page === "Care rota" && circleId && (
            <>
              <RotaView circleId={circleId} />
              <Availability circleId={circleId} />
            </>
          )}
          {page === "Care rota" && !circleId && (
            <section className="card pad">
              <h2>Today’s shifts</h2>
              {viewData.shifts.map((s, i) => (
                <div className="listRow" key={i}>
                  <div>
                    <b>{s.title}</b>
                    <small>
                      {s.time} · {s.person}
                    </small>
                  </div>
                  {s.person === "Unclaimed" && (
                    <button
                      className="outline"
                      onClick={() =>
                        setData((d) => ({
                          ...d,
                          shifts: d.shifts.map((x, j) =>
                            j === i ? { ...x, person: names[0] } : x,
                          ),
                        }))
                      }
                    >
                      Claim shift
                    </button>
                  )}
                </div>
              ))}
              <button className="outline" onClick={() => setModal("shift")}>
                Add shift
              </button>
            </section>
          )}
          {page === "Family circle" && circleId && (
            <section className="card pad">
              <h2>Care circles</h2>
              <label>
                Current circle
                <select
                  value={circleId}
                  onChange={(e) => setCircleId(e.target.value)}
                >
                  {circleList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const r = await fetch("/api/workspace", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      name: newCircle,
                      data: {
                        episodes: [],
                        entries: [],
                        shifts: [],
                        handover: false,
                      },
                    }),
                  });
                  if (!r.ok) {
                    setError("Could not create circle");
                    return;
                  }
                  const id = (await r.json()).id;
                  setCircleList((v) => [...v, { id, name: newCircle }]);
                  setCircleId(id);
                  setNewCircle("");
                }}
              >
                <label>
                  New circle name
                  <input
                    required
                    maxLength={100}
                    value={newCircle}
                    onChange={(e) => setNewCircle(e.target.value)}
                  />
                </label>
                <button className="outline">Create circle</button>
              </form>
            </section>
          )}
          {page === "Family circle" && circleId && (
            <MemberAdmin circleId={circleId} />
          )}
          {page === "Family circle" && !circleId && <DemoProfile />}
          {page === "Family circle" && (
            <section className="card pad">
              <h2>Circle members</h2>
              {circleId && (
                <>
                  <button
                    className="primary"
                    onClick={() => {
                      setInviteLink("");
                      setModal("invite");
                    }}
                  >
                    Invite caregiver
                  </button>
                  <button
                    className="outline"
                    onClick={() => setModal("accept")}
                  >
                    Accept invitation
                  </button>
                </>
              )}
              {(circleId
                ? rota.data?.people.map((p) => p.name) || memberNames
                : names
              ).map((n) => (
                <div className="listRow" key={n}>
                  <span className="tiny">
                    {n
                      .split(" ")
                      .map((x) => x[0])
                      .join("")}
                  </span>
                  <b>{n}</b>
                  <small>{n === names[0] ? "Owner" : "Caregiver"}</small>
                </div>
              ))}
              {!circleId && (
                <p>These members belong to the fictional demo circle.</p>
              )}
            </section>
          )}
          {page === "Care handover" && circleId && (
            <Handover circleId={circleId} />
          )}
          {page === "Care handover" && !circleId && (
            <section className="card pad">
              <h2>Upcoming handover</h2>
              <p>
                From {names[0]} to {names[1]}
              </p>
              {viewData.entries.map((e, i) => (
                <p key={i}>
                  {e.title}: {e.text}
                </p>
              ))}
              <h3>Upcoming responsibilities</h3>
              {viewData.shifts.map((s, i) => (
                <p key={i}>
                  {s.title} · {s.person}
                </p>
              ))}
              <button
                className="primary"
                onClick={() => setData((d) => ({ ...d, handover: true }))}
                disabled={viewData.handover}
              >
                {viewData.handover ? "Acknowledged" : "Acknowledge handover"}
              </button>
              <DemoHandoverHistory />
            </section>
          )}
          {page === "Insights" && (
            <section className="card pad">
              <h2>Recorded observations</h2>
              <p>
                All recorded episodes · Sample size {viewData.episodes.length}
              </p>
              <InsightChart
                counts={scenarios
                  .map((name, i) => ({
                    name,
                    count: viewData.episodes.filter((e) => e.scenario === i)
                      .length,
                  }))
                  .filter((row) => row.count > 0)}
              />
              <ObservationInsights
                episodes={viewData.episodes}
                shifts={viewData.shifts}
              />
            </section>
          )}
          {page === "Resources" && (
            <section className="card pad">
              <h2>Educational resources</h2>
              <input
                aria-label="Search resources"
                placeholder="Search resources"
                value={resourceSearch}
                onChange={(e) => setResourceSearch(e.target.value)}
              />
              {resources
                .filter((r) =>
                  (r.title + r.organization)
                    .toLowerCase()
                    .includes(resourceSearch.toLowerCase()),
                )
                .map((r) => (
                  <div className="listRow" key={r.id}>
                    <a href={r.url} target="_blank" rel="noreferrer">
                      {r.organization} · {r.title} ↗
                    </a>
                  </div>
                ))}
              <p>Educational information; not a personalized treatment plan.</p>
            </section>
          )}
          {page === "Settings" && circleId && (
            <>
              <Profile circleId={circleId} />
              <Preferences circleId={circleId} />
              <ShareSummary circleId={circleId} />
              <ContentAdmin />
            </>
          )}
          {page === "Settings" && !circleId && <DemoNotifications />}
          {page === "Settings" && (
            <section className="card pad">
              <h2>Workspace settings</h2>
              {circleId ? (
                <button
                  className="outline"
                  onClick={async () => {
                    await authClient.signOut();
                    queryClient.clear();
                    setCircleId("");
                    setCircleList([]);
                    setAccountName("");
                    setData(defaults);
                    setPage("Overview");
                  }}
                >
                  Sign out
                </button>
              ) : (
                <button className="primary" onClick={() => setModal("auth")}>
                  Sign in or create account
                </button>
              )}
              <button
                className="outline"
                onClick={() => {
                  setLight(!light);
                  localStorage.setItem(
                    "carecircle-theme",
                    !light ? "light" : "dark",
                  );
                }}
              >
                Toggle appearance
              </button>
              <button className="outline" onClick={() => setModal("reset")}>
                Reset fictional demo
              </button>
            </section>
          )}
        </div>
      </main>
      {modal === "plan" && (
        <CarePlan
          name={
            circleId
              ? profile.data?.preferredName ||
                circleList.find((c) => c.id === circleId)?.name ||
                "Care circle"
              : "Mitchell family"
          }
          onClose={() => setModal("")}
          sections={[
            {
              title: "Preferences",
              lines: [
                ...Object.entries(profile.data?.preferences || {})
                  .filter(([key]) => key !== "excludedStrategies")
                  .flatMap(([key, values]) =>
                    values.map((v) => key + " · " + v),
                  ),
                ...viewData.entries.map((e) => e.title + " — " + e.text),
              ],
            },
            {
              title: "Helpful approaches",
              lines: viewData.episodes
                .filter((e) => e.outcome === "Helpful")
                .slice(0, 3)
                .map((e) => scenarios[e.scenario] + " · " + e.strategy),
            },
            {
              title: "Responsibilities",
              lines: viewData.shifts
                .slice(0, 3)
                .map((s) => s.title + " · " + s.person),
            },
          ]}
        />
      )}
      {modal && modal !== "plan" && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setModal("");
          }}
        >
          <DialogContent
            showCloseButton={false}
            className={"shell careDialog " + (light ? "light" : "")}
          >
            <DialogTitle className="sr-only">
              {modal === "auth" ? "Private care workspace" : modal}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Workspace form
            </DialogDescription>
            <Button
              variant="ghost"
              size="icon"
              className="close iconBtn"
              onClick={() => setModal("")}
              aria-label="Close"
            >
              <X />
            </Button>
            {error &&
              modal !== "auth" &&
              modal !== "invite" &&
              modal !== "accept" && <p role="alert">{error}</p>}
            {modal === "invite" ? (
              <>
                <h2>Invite caregiver</h2>
                <label>
                  Email
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                  />
                </label>
                <label>
                  Role
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                  >
                    {["caregiver", "coordinator", "professional", "viewer"].map(
                      (r) => (
                        <option key={r}>{r}</option>
                      ),
                    )}
                  </select>
                </label>
                <button
                  className="primary"
                  onClick={() => invitation("invite")}
                >
                  Create invitation
                </button>
                {inviteLink && (
                  <label>
                    Invitation token (share privately with the invited person)
                    <input readOnly value={inviteLink} />
                  </label>
                )}
                {error && <p role="alert">{error}</p>}
              </>
            ) : modal === "accept" ? (
              <>
                <h2>Accept invitation</h2>
                <label>
                  Invitation token
                  <input
                    value={inviteToken}
                    onChange={(e) => setInviteToken(e.target.value)}
                  />
                </label>
                <button
                  className="primary"
                  onClick={() => invitation("accept")}
                >
                  Accept
                </button>
                {error && <p role="alert">{error}</p>}
              </>
            ) : modal === "auth" ? (
              <>
                <h2>Private care workspace</h2>
                <label>
                  Name for new account
                  <input
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                  />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>
                {error && <p role="alert">{error}</p>}
                <button className="primary" onClick={() => authenticate(false)}>
                  Sign in
                </button>
                <button className="outline" onClick={() => authenticate(true)}>
                  Create account
                </button>
              </>
            ) : modal === "episode" ? (
              <>
                <h2>{editingId ? "Edit episode" : "Record episode"}</h2>
                <label>
                  Scenario
                  <select
                    value={scenario}
                    onChange={(e) => setScenario(+e.target.value)}
                  >
                    {scenarios.map((s, i) => (
                      <option key={s} value={i}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Outcome
                  <select
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value)}
                  >
                    {outcomes.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Date and time
                  <input
                    type="datetime-local"
                    required
                    value={recordDate}
                    onChange={(e) => setRecordDate(e.target.value)}
                  />
                </label>
                <label>
                  Strategy attempted
                  <input
                    value={recordStrategy}
                    onChange={(e) => setRecordStrategy(e.target.value)}
                  />
                </label>
                <label>
                  Observed context
                  <input
                    value={recordContext}
                    onChange={(e) => setRecordContext(e.target.value)}
                  />
                </label>
                <label>
                  Notes
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                  />
                </label>
                {editingId && circleId && (
                  <details>
                    <summary>Change history</summary>
                    {history.data?.map((r, i) => (
                      <p key={i}>
                        {new Date(r.createdAt).toLocaleString()} ·{" "}
                        {r.snapshot.outcome} · {r.snapshot.strategy} ·{" "}
                        {r.snapshot.notes}
                      </p>
                    ))}
                  </details>
                )}
                <button className="primary" onClick={saveEpisode}>
                  Save episode
                </button>
              </>
            ) : modal === "entry" ? (
              <>
                <h2>Add observation</h2>
                <input
                  placeholder="Title"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                />
                <button
                  className="primary"
                  disabled={!input.trim()}
                  onClick={async () => {
                    if (circleId) {
                      if (
                        !(await saveRecord({
                          kind: "entry",
                          title: input,
                          text: input,
                        }))
                      )
                        return;
                    } else
                      setData((d) => ({
                        ...d,
                        entries: [...d.entries, { title: input, text: input }],
                      }));
                    setInput("");
                    setModal("");
                  }}
                >
                  Save observation
                </button>
              </>
            ) : modal === "shift" ? (
              <>
                <h2>Add open shift</h2>
                <input
                  placeholder="Responsibility"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                />
                <button
                  className="primary"
                  disabled={!input.trim()}
                  onClick={() => {
                    setData((d) => ({
                      ...d,
                      shifts: [
                        ...d.shifts,
                        {
                          title: input,
                          person: "Unclaimed",
                          time: "Time to arrange",
                        },
                      ],
                    }));
                    setInput("");
                    setModal("");
                  }}
                >
                  Save shift
                </button>
              </>
            ) : (
              <>
                <h2>Reset demo?</h2>
                <button
                  className="primary"
                  onClick={() => {
                    setData(defaults);
                    setModal("");
                  }}
                >
                  Reset
                </button>
              </>
            )}
          </DialogContent>
        </Dialog>
      )}
      <div className="bottomNav">
        {[
          ["Overview", "Home"],
          ["Get help now", "Help now"],
          ["Episode journal", "Journal"],
          ["Care rota", "Schedule"],
        ].map(([p, l]) => (
          <button key={p} onClick={() => go(p)}>
            {l}
          </button>
        ))}
        <button onClick={() => setMenu(!menu)}>More</button>
      </div>
    </div>
  );
}
