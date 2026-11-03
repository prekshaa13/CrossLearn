import { useEffect, useState } from "react";
import { api } from "../api";
import { Card, PageHeading, Stat, Tag } from "../components/ui";

type Count = { name: string; count: number };

type MetricsData = {
  totals: { profiles: number; hours: number; sessions: number; completed: number; rating: number };
  skills: Count[];
  tags: Count[];
  transactions: { id: number; user_name: string; amount: number; reason: string; date: string }[];
  profiles: { id: number; name: string; email: string; credits: number; is_admin: boolean; joined: string }[];
};

// Admin only: the server rejects anyone else.
export default function Metrics() {
  const [data, setData] = useState<MetricsData | null>(null);

  useEffect(() => {
    api("/api/metrics").then(setData);
  }, []);

  if (!data) return null;
  const { totals } = data;
  const rate = totals.sessions ? Math.round((totals.completed / totals.sessions) * 100) : 0;
  const maxSkill = Math.max(1, ...data.skills.map((s) => s.count));

  return (
    <>
      <PageHeading title="Usage metrics" text="A simple view of skill exchange activity across campus." />

      <div className="grid cols-3">
        <Stat label="Profiles created" value={totals.profiles} />
        <Stat label="Credit hours exchanged" value={totals.hours} />
        <Stat label="Completion rate" value={`${rate}%`} note="Sessions confirmed by both users" />
      </div>

      <div className="grid cols-2">
        <Card title="Skills offered" action={<span className="muted small">Teachers</span>}>
          {data.skills.map((s) => (
            <div className="bar-row" key={s.name}>
              <span>{s.name}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${(s.count / maxSkill) * 100}%` }} /></div>
              <strong>{s.count}</strong>
            </div>
          ))}
        </Card>
        <Card title="Feedback">
          <p className="stat-value">{totals.rating} <span className="muted small">out of 5 average rating</span></p>
          <div className="row wrap">
            {data.tags.map((t) => <Tag key={t.name}>{t.name} · {t.count}</Tag>)}
          </div>
        </Card>
      </div>

      <div className="grid cols-2">
        <Card title="Credit exchange">
          <div className="table-scroll">
            <div className="table-row table-head"><span>User</span><span>Activity</span><span className="right">Amount</span></div>
            {data.transactions.map((t) => (
              <div className="table-row" key={t.id}>
                <span>{t.user_name}<small>{t.date}</small></span>
                <span>{t.reason}</span>
                <span className={`right ${t.amount > 0 ? "good" : ""}`}>{t.amount > 0 ? "+" : ""}{t.amount}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Profiles">
          <div className="table-scroll">
            <div className="table-row table-head"><span>Name</span><span>Joined</span><span className="right">Credits</span></div>
            {data.profiles.map((p) => (
              <div className="table-row" key={p.id}>
                <span>{p.name}{p.is_admin ? " (admin)" : ""}<small>{p.email}</small></span>
                <span>{p.joined}</span>
                <span className="right">{p.credits}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
