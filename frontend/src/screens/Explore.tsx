import { FormEvent, useEffect, useState } from "react";
import { api, ProfileCard, User } from "../api";
import { Button, Card, Message, PageHeading, Tag, initials } from "../components/ui";

// One person in the results, with a small form to request a session.
function PersonCard({ person, user, onChange }: { person: ProfileCard; user: User; onChange: () => void }) {
  const [skill, setSkill] = useState(person.teach[0]?.name || "");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function request() {
    setError("");
    try {
      await api("/api/sessions", "POST", { teacher_id: person.id, skill, date });
      setMessage("Session requested. Contact them to agree on time and place.");
      onChange();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="card profile-card">
      <div className="row between">
        <div className="row">
          <div className="date-box" style={{ width: 46 }}>{initials(person.first_name, person.last_name)}</div>
          <div>
            <h2>{person.first_name} {person.last_name}</h2>
            <p className="muted small">{person.email} · {person.phone || "no phone"}</p>
          </div>
        </div>
      </div>

      <div>
        <p className="kicker">Can teach</p>
        <div className="row wrap">
          {person.teach.map((s) => (
            <Tag key={s.name}>{s.name}{s.rating ? ` ★ ${s.rating} (${s.reviews})` : ""}</Tag>
          ))}
          {person.teach.length === 0 && <span className="muted small">Nothing yet</span>}
        </div>
      </div>
      <div>
        <p className="kicker">Wants to learn</p>
        <div className="row wrap">
          {person.learn.map((s) => <Tag muted key={s.name}>{s.name}</Tag>)}
          {person.learn.length === 0 && <span className="muted small">Nothing yet</span>}
        </div>
      </div>

      {person.teach.length > 0 && !message && (
        <div className="stack" style={{ marginTop: "auto" }}>
          <div className="grid cols-2" style={{ marginBottom: 0 }}>
            <select value={skill} onChange={(e) => setSkill(e.target.value)}>
              {person.teach.map((s) => <option key={s.name}>{s.name}</option>)}
            </select>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <Button onClick={request} disabled={user.credits < 1}>Request a session (1 credit)</Button>
          {user.credits < 1 && <p className="muted small">You need a credit. Teach a session or buy credits.</p>}
          {error && <Message error>{error}</Message>}
        </div>
      )}
      {message && <Message>{message}</Message>}
    </div>
  );
}

export default function Explore({ user, onChange }: { user: User; onChange: () => void }) {
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<ProfileCard[]>([]);
  const [popular, setPopular] = useState<string[]>([]);

  async function search(q: string) {
    const data = await api("/api/profiles?q=" + encodeURIComponent(q));
    setPeople(data.profiles);
    setPopular(data.popular);
  }

  useEffect(() => {
    search("");
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    search(query);
  }

  function pickPopular(name: string) {
    setQuery(name);
    search(name);
  }

  return (
    <>
      <PageHeading
        title="Explore skills"
        text="Find another student by name or skill."
        action={<span className="credit-pill">{user.credits} credit hours</span>}
      />
      <form className="search" onSubmit={submit}>
        <input placeholder="Search by name or skill..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <Button type="submit">Search</Button>
      </form>
      <div className="row wrap" style={{ marginBottom: 20 }}>
        <span className="muted small">Popular:</span>
        {popular.map((name) => <Tag key={name} onClick={() => pickPopular(name)}>{name}</Tag>)}
      </div>
      <p className="small" style={{ fontWeight: 700, marginBottom: 12 }}>{people.length} profiles</p>
      <div className="grid cols-3">
        {people.map((person) => <PersonCard key={person.id} person={person} user={user} onChange={onChange} />)}
      </div>
    </>
  );
}
