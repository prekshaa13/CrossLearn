import { useEffect, useState } from "react";
import { api, User } from "./api";
import { Icon } from "./components/ui";
import Credits from "./screens/Credits";
import Dashboard from "./screens/Dashboard";
import Explore from "./screens/Explore";
import Login from "./screens/Login";
import Metrics from "./screens/Metrics";
import Profile from "./screens/Profile";

export type Screen = "dashboard" | "explore" | "profile" | "credits" | "metrics";

const NAV: { id: Screen; label: string; icon: string; adminOnly?: boolean }[] = [
  { id: "dashboard", label: "Dashboard", icon: "home" },
  { id: "explore", label: "Explore skills", icon: "search" },
  { id: "profile", label: "My profile", icon: "user" },
  { id: "credits", label: "Credit history", icon: "credit" },
  { id: "metrics", label: "User metrics", icon: "chart", adminOnly: true },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  // Returning from the Stripe payment page lands on the credits screen
  const [screen, setScreen] = useState<Screen>(window.location.search.includes("payment=") ? "credits" : "dashboard");
  const [menuOpen, setMenuOpen] = useState(false);

  // Reload the logged-in user (also refreshes the credit balance).
  async function loadUser() {
    try {
      const me = await api<User>("/api/me");
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    }
  }

  useEffect(() => {
    loadUser().finally(() => setLoading(false));
  }, []);

  async function onLogin() {
    const me = await loadUser();
    // New users have no phone number yet, so send them to fill in their profile.
    setScreen(me && !me.phone ? "profile" : "dashboard");
  }

  async function logout() {
    await api("/api/logout", "POST");
    setUser(null);
  }

  if (loading) return null;
  if (!user) return <Login onLogin={onLogin} />;

  const pages: Record<Screen, JSX.Element> = {
    dashboard: <Dashboard user={user} onChange={loadUser} goTo={setScreen} />,
    explore: <Explore user={user} onChange={loadUser} />,
    profile: <Profile user={user} onSaved={loadUser} />,
    credits: <Credits user={user} onChange={loadUser} />,
    metrics: <Metrics />,
  };

  return (
    <>
      <aside className={menuOpen ? "sidebar open" : "sidebar"}>
        <div className="brand">CrossLearn</div>
        {NAV.filter((item) => !item.adminOnly || user.is_admin).map((item) => (
          <button
            key={item.id}
            className={screen === item.id ? "nav-item active" : "nav-item"}
            onClick={() => { setScreen(item.id); setMenuOpen(false); }}
          >
            <Icon name={item.icon} /> {item.label}
          </button>
        ))}
        <div className="sidebar-bottom">
          <button className="nav-item" onClick={logout}><Icon name="logout" /> Sign out</button>
          <div className="user-line">{user.first_name} {user.last_name}</div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)}>Menu</button>
          <span className="muted small">University Skill Exchange</span>
          <span className="credit-pill">{user.credits} credit hours</span>
        </header>
        <main className="content">{pages[screen]}</main>
      </div>
    </>
  );
}
