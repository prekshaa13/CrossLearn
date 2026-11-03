import { useEffect, useState } from "react";
import { api } from "../api";
import { Button, Card, Message } from "../components/ui";

export default function Login({ onLogin }: { onLogin: () => void }) {
  const [config, setConfig] = useState({ devLogin: false, microsoftLogin: false });
  const [email, setEmail] = useState("pa5302@princeton.edu");
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/config").then(setConfig);
  }, []);

  async function directLogin() {
    try {
      await api("/api/dev-login", "POST", { email });
      onLogin();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="login-page">
      <div className="login-box stack">
        <div>
          <h1>CrossLearn</h1>
          <p className="muted">Teach a skill, earn a credit. Spend it learning from someone else on campus.</p>
        </div>

        <Card title="Sign in">
          <div className="stack">
            <Button onClick={() => (window.location.href = "/auth/login")}>Sign in with university account (Microsoft)</Button>
            {!config.microsoftLogin && <p className="muted small">Microsoft Entra is not configured yet (see README).</p>}
          </div>
        </Card>

        {config.devLogin && (
          <Card title="Direct login (testing only)">
            <div className="stack">
              <label>
                Email
                <input value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <p className="muted small">Try pa5302@princeton.edu (admin) or alex@princeton.edu. A new email creates a new account.</p>
              <Button variant="secondary" onClick={directLogin}>Log in</Button>
              {error && <Message error>{error}</Message>}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
