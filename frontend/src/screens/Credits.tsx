import { useEffect, useState } from "react";
import { api, Transaction, User } from "../api";
import { Button, Card, Message, PageHeading } from "../components/ui";

export default function Credits({ user, onChange }: { user: User; onChange: () => void }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [hours, setHours] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setTransactions(await api("/api/credits"));
    onChange();
  }

  useEffect(() => {
    load();
  }, []);

  async function buy() {
    setMessage("");
    setError("");
    try {
      await api("/api/credits/buy", "POST", { hours });
      setMessage(`Added ${hours} credit hour(s)`);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <PageHeading title="Credit history" text="One hour taught earns one credit. One hour learned uses one credit." />

      <div className="banner">
        <div>
          <p className="small">AVAILABLE BALANCE</p>
          <strong>{user.credits} hours</strong>
        </div>
        <div className="row">
          <input type="number" min={1} max={20} value={hours} onChange={(e) => setHours(Number(e.target.value))} style={{ width: 80 }} />
          <Button variant="secondary" onClick={buy}>Buy credits</Button>
        </div>
      </div>
      {message && <Message>{message}</Message>}
      {error && <Message error>{error}</Message>}

      <Card title="All transactions">
        <div className="table-scroll">
          <div className="table-row table-head"><span>Activity</span><span>Date</span><span className="right">Amount</span></div>
          {transactions.map((t) => (
            <div className="table-row" key={t.id}>
              <strong>{t.reason}</strong>
              <span>{t.date}</span>
              <span className={`right ${t.amount > 0 ? "good" : ""}`}>{t.amount > 0 ? "+" : ""}{t.amount} hr</span>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
