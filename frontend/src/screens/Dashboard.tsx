import { useEffect, useState } from "react";
import { api, Session, Transaction, User } from "../api";
import type { Screen } from "../App";
import FeedbackForm from "../components/FeedbackForm";
import { Button, Card, PageHeading, Stat, Tag } from "../components/ui";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

type Props = { user: User; onChange: () => void; goTo: (screen: Screen) => void };

export default function Dashboard({ user, onChange, goTo }: Props) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activity, setActivity] = useState<Transaction[]>([]);

  async function load() {
    setSessions(await api("/api/sessions"));
    setActivity(await api("/api/credits"));
    onChange(); // refresh the credit balance
  }

  useEffect(() => {
    load();
  }, []);

  async function act(id: number, action: "ack" | "issue") {
    await api(`/api/sessions/${id}/${action}`, "POST");
    load();
  }

  const today = new Date().toISOString().slice(0, 10);
  const scheduled = sessions.filter((s) => s.status === "scheduled");
  const upcoming = scheduled.filter((s) => s.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const toConfirm = scheduled.filter((s) => !s.my_ack && s.date <= today);
  const toRate = sessions.filter((s) => s.status === "completed" && s.role === "student" && !s.rated);
  const completed = sessions.filter((s) => s.status === "completed");
  const learners = new Set(completed.filter((s) => s.role === "teacher").map((s) => s.other_email)).size;
  const next = upcoming[0];

  return (
    <>
      <PageHeading
        title={`Hello, ${user.first_name}`}
        text="Here's what's happening with your skill exchanges."
        action={<Button onClick={() => goTo("explore")}>Find a skill</Button>}
      />

      <div className="grid cols-3">
        <Stat label="Credit balance" value={`${user.credits} hours`} note="Available to spend" />
        <Stat label="Sessions completed" value={completed.length} note="Both sides confirmed" />
        <Stat label="Skills shared" value={user.teach.length} note={`Across ${learners} learners`} />
      </div>

      <div className="grid cols-2">
        <Card title="Upcoming session" kicker="Next up" action={next && <Tag>Scheduled</Tag>}>
          {next ? (
            <div className="row">
              <div className="date-box">
                {Number(next.date.slice(8))}
                <small>{MONTHS[Number(next.date.slice(5, 7)) - 1]}</small>
              </div>
              <div>
                <h3>{next.skill}</h3>
                <p className="muted small">
                  {next.role === "teacher" ? "Teaching" : "Learning from"} {next.other_name}
                </p>
                <p className="muted small">{next.other_email} · {next.other_phone || "no phone"}</p>
              </div>
            </div>
          ) : (
            <p className="muted">Nothing scheduled. Find a skill to get started.</p>
          )}
        </Card>

        <Card title="Session confirmation" kicker="To do">
          {toConfirm.length + toRate.length === 0 && <p className="muted">You're all caught up.</p>}

          {toConfirm.map((s) => (
            <div className="stack todo-item" key={s.id}>
              <div>
                <h3>{s.skill}</h3>
                <p className="muted small">With {s.other_name} · {s.date}</p>
              </div>
              <p className="small">Did this {s.hours}-hour session take place?</p>
              <div className="row">
                <Button onClick={() => act(s.id, "ack")}>Yes, completed</Button>
                <Button variant="ghost" onClick={() => act(s.id, "issue")}>Report an issue</Button>
              </div>
            </div>
          ))}

          {toRate.map((s) => (
            <div className="stack todo-item" key={s.id}>
              <div>
                <h3>Rate {s.skill} with {s.other_name}</h3>
                <p className="muted small">Credits moved. Tell us how it went.</p>
              </div>
              <FeedbackForm sessionId={s.id} onDone={load} />
            </div>
          ))}
        </Card>
      </div>

      <Card title="Recent activity" kicker="Account" action={<Button variant="ghost" onClick={() => goTo("credits")}>View all</Button>}>
        {activity.slice(0, 4).map((t) => (
          <div className="item" key={t.id}>
            <div>
              <h3>{t.reason}</h3>
              <p className="muted small">{t.date}</p>
            </div>
            <strong className={t.amount > 0 ? "good" : ""}>{t.amount > 0 ? "+" : ""}{t.amount} hr</strong>
          </div>
        ))}
      </Card>
    </>
  );
}
