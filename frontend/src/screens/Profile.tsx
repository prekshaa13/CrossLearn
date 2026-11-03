import { FormEvent, useState } from "react";
import { api, User } from "../api";
import { Button, Card, Message, PageHeading, Tag } from "../components/ui";

// Turn "Knitting, Drawing" into ["Knitting", "Drawing"]
const toList = (text: string) => text.split(",").map((s) => s.trim()).filter(Boolean);

export default function Profile({ user, onSaved }: { user: User; onSaved: () => void }) {
  const [firstName, setFirstName] = useState(user.first_name);
  const [lastName, setLastName] = useState(user.last_name);
  const [phone, setPhone] = useState(user.phone);
  const [teach, setTeach] = useState(user.teach.join(", "));
  const [learn, setLearn] = useState(user.learn.join(", "));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function save(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setError("");
    try {
      await api("/api/profile", "PUT", {
        first_name: firstName,
        last_name: lastName,
        phone,
        teach: toList(teach),
        learn: toList(learn),
      });
      await onSaved();
      setMessage("Changes saved");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <PageHeading title="Your profile" text="Keep your contact details and skills up to date. Other students use them to reach you." />
      <form className="stack" style={{ maxWidth: 850 }} onSubmit={save}>
        <Card title="University identity" kicker="Step 1">
          <div className="grid cols-2" style={{ marginBottom: 0 }}>
            <label>First name<input value={firstName} onChange={(e) => setFirstName(e.target.value)} /></label>
            <label>Last name<input value={lastName} onChange={(e) => setLastName(e.target.value)} /></label>
            <label>University email<input value={user.email} disabled /></label>
            <label>Phone number<input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
          </div>
        </Card>

        <Card title="Skills exchange" kicker="Step 2">
          <div className="stack">
            <label>
              Skills you can teach (separate with commas)
              <input value={teach} onChange={(e) => setTeach(e.target.value)} />
            </label>
            <div className="row wrap">{toList(teach).map((s) => <Tag key={s}>{s}</Tag>)}</div>
            <label>
              Skills you want to learn (separate with commas)
              <input value={learn} onChange={(e) => setLearn(e.target.value)} />
            </label>
            <div className="row wrap">{toList(learn).map((s) => <Tag muted key={s}>{s}</Tag>)}</div>
          </div>
        </Card>

        <div className="row" style={{ justifyContent: "flex-end" }}>
          {message && <Message>{message}</Message>}
          {error && <Message error>{error}</Message>}
          <Button type="submit">Save profile</Button>
        </div>
      </form>
    </>
  );
}
