import { useEffect, useState } from "react";
import { api, Transaction, User } from "../api";
import { Button, Card, PageHeading } from "../components/ui";

export default function Credits({ user, onChange }: { user: User; onChange: () => void }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [hours, setHours] = useState("1"); // kept as text so the box can be emptied while typing
  const [config, setConfig] = useState({ paymentsEnabled: false, creditPriceCents: 0, currency: "usd" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setTransactions(await api("/api/credits"));
    onChange();
  }

  // Stripe sends the user back here with ?payment=success&session_id=... or ?payment=cancelled
  async function handleReturnFromStripe() {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("payment");
    if (!result) return;
    window.history.replaceState({}, "", "/"); // clear the query so a refresh does not repeat this
    if (result === "cancelled") {
      setError("Payment cancelled. You were not charged.");
      return;
    }
    try {
      const data = await api("/api/credits/confirm", "POST", { session_id: params.get("session_id") });
      data.paid ? setMessage("Payment received. Your credits have been added.") : setError("Payment not completed yet.");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    api("/api/config").then(setConfig);
    handleReturnFromStripe().then(load);
  }, []);

  async function buy() {
    setMessage("");
    setError("");
    try {
      const { url } = await api("/api/credits/buy", "POST", { hours: Number(hours) });
      window.location.href = url; // go to Stripe's payment page
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const count = Number(hours); // an empty box counts as 0
  const validHours = Number.isInteger(count) && count >= 1 && count <= 20;
  const total = new Intl.NumberFormat(undefined, { style: "currency", currency: config.currency.toUpperCase() })
    .format((count * config.creditPriceCents) / 100);

  return (
    <>
      <PageHeading title="Credit history" text="One hour taught earns one credit. One hour learned uses one credit." />

      <div className="banner">
        <div>
          <p className="small">AVAILABLE BALANCE</p>
          <strong>{user.credits} hours</strong>
        </div>
        <div className="row">
          <input type="number" min={1} max={20} value={hours} onChange={(e) => setHours(e.target.value)} style={{ width: 80 }} />
          <Button variant="secondary" onClick={buy} disabled={!config.paymentsEnabled || !validHours}>
            {validHours ? `Buy credits (${total})` : "Enter number 1 to 20"}
          </Button>
        </div>
      </div>
      {!config.paymentsEnabled && <p className="muted small">Buying credits is not available yet (payments are not configured).</p>}
      {message && <p className="message payment-received">{message}</p>}
      {error && <p className={error.startsWith("Payment cancelled") ? "message error payment-cancelled" : "message error"}>{error}</p>}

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
