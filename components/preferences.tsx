"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
type Preferences = {
  email: boolean;
  weekly: boolean;
  quietStart: string;
  quietEnd: string;
};
type Notice = { id: string; kind: string; readAt: string | null };
export default function Preferences({ circleId }: { circleId: string }) {
  const client = useQueryClient(),
    router = useRouter();
  const query = useQuery<{
    notifications: Notice[];
    preferences: Preferences;
    timezone: string;
  }>({
    queryKey: ["notifications"],
    queryFn: async () => {
      const r = await fetch("/api/notifications");
      if (!r.ok) throw Error("Could not load settings");
      return r.json();
    },
  });
  const [prefs, setPrefs] = useState<Preferences | null>(null),
    [zone, setZone] = useState(""),
    [days, setDays] = useState(""),
    [password, setPassword] = useState(""),
    [action, setAction] = useState(""),
    [message, setMessage] = useState("");
  const value = prefs ||
    query.data?.preferences || {
      email: false,
      weekly: false,
      quietStart: "22:00",
      quietEnd: "07:00",
    };
  const mutation = useMutation({
    mutationFn: async (body: unknown) => {
      const r = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw Error("Could not save settings");
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["notifications"] });
      setMessage("Settings saved");
    },
  });
  async function remove() {
    const r = await fetch("/api/privacy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, circleId, password }),
    });
    const result = await r.json();
    if (!r.ok) {
      setMessage(result.error || "Deletion failed");
      return;
    }
    setPassword("");
    setAction("");
    setMessage("Deletion completed");
    await fetch("/api/auth/sign-out", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    client.clear();
    router.replace("/");
    router.refresh();
  }
  return (
    <section className="card pad">
      <h2>Notifications and privacy</h2>
      {query.data?.notifications
        .filter((n) => !n.readAt)
        .map((n) => (
          <div className="listRow" key={n.id}>
            <span>{n.kind.replaceAll("_", " ")}</span>
            <button
              className="outline"
              onClick={() => mutation.mutate({ action: "read", id: n.id })}
            >
              Mark read
            </button>
          </div>
        ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate({
            action: "preferences",
            timezone: zone || query.data?.timezone || "UTC",
            preferences: value,
          });
        }}
      >
        <label className="checkLabel">
          <input
            type="checkbox"
            checked={value.email}
            onChange={(e) => setPrefs({ ...value, email: e.target.checked })}
          />
          Email reminders
        </label>
        <label className="checkLabel">
          <input
            type="checkbox"
            checked={value.weekly}
            onChange={(e) => setPrefs({ ...value, weekly: e.target.checked })}
          />
          Weekly summaries
        </label>
        <label>
          Time zone
          <input
            value={zone || query.data?.timezone || "UTC"}
            onChange={(e) => setZone(e.target.value)}
          />
        </label>
        <label>
          Quiet hours start
          <input
            type="time"
            value={value.quietStart}
            onChange={(e) => setPrefs({ ...value, quietStart: e.target.value })}
          />
        </label>
        <label>
          Quiet hours end
          <input
            type="time"
            value={value.quietEnd}
            onChange={(e) => setPrefs({ ...value, quietEnd: e.target.value })}
          />
        </label>
        <button className="primary">Save preferences</button>
      </form>
      <h3>Data retention</h3>
      <label>
        Keep episodes for days, blank for unlimited
        <input
          type="number"
          min={30}
          max={3650}
          value={days}
          onChange={(e) => setDays(e.target.value)}
        />
      </label>
      <button
        className="outline"
        onClick={() =>
          mutation.mutate({
            action: "retention",
            circleId,
            days: days ? +days : null,
          })
        }
      >
        Save retention
      </button>
      <p>
        <a href="/api/privacy">Download my data</a>
      </p>
      {["delete-circle", "delete-account"].map((a) => (
        <button
          key={a}
          className="outline"
          onClick={() => {
            setAction(a);
            setMessage("");
          }}
        >
          {a === "delete-circle" ? "Delete circle" : "Delete account"}
        </button>
      ))}
      {action && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void remove();
          }}
        >
          <p>
            This permanently deletes{" "}
            {action === "delete-circle"
              ? "the circle and its shared records"
              : "your account. Delete owned circles first"}
            .
          </p>
          <label>
            Confirm with your password
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button className="primary">Confirm deletion</button>
          <button
            type="button"
            className="outline"
            onClick={() => setAction("")}
          >
            Cancel
          </button>
        </form>
      )}
      {(message || mutation.error) && (
        <p role="status">{message || mutation.error?.message}</p>
      )}
    </section>
  );
}
