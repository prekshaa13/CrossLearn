// Small building blocks shared by every screen.
import type { ReactNode } from "react";

const ICONS: Record<string, ReactNode> = {
  home: <path d="M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></>,
  credit: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 9h18" /></>,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  logout: <path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9" />,
  check: <path d="m5 12 4 4L19 6" />,
};

export function Icon({ name }: { name: string }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

type ButtonProps = {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
};

export function Button({ children, variant = "primary", onClick, type = "button", disabled }: ButtonProps) {
  return (
    <button className={`button button-${variant}`} onClick={onClick} type={type} disabled={disabled}>
      {children}
    </button>
  );
}

export function Tag({ children, muted, onClick }: { children: ReactNode; muted?: boolean; onClick?: () => void }) {
  return (
    <span className={`tag${muted ? " tag-muted" : ""}${onClick ? " tag-click" : ""}`} onClick={onClick}>
      {children}
    </span>
  );
}

export function Card({ title, kicker, action, children }: { title?: string; kicker?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      {title && (
        <div className="card-header">
          <div>
            {kicker && <p className="kicker">{kicker}</p>}
            <h2>{title}</h2>
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeading({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p className="muted">{text}</p>
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <Card>
      <p className="muted small">{label}</p>
      <p className="stat-value">{value}</p>
      {note && <p className="muted small">{note}</p>}
    </Card>
  );
}

export function Message({ children, error }: { children: ReactNode; error?: boolean }) {
  return <p className={error ? "message error" : "message"}>{children}</p>;
}

export function initials(first: string, last = "") {
  return (first[0] || "") + (last[0] || "");
}
