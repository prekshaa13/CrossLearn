// Talks to the Flask backend. Every screen uses `api()` instead of calling fetch directly.

export type User = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  is_admin: boolean;
  credits: number;
  teach: string[];
  learn: string[];
};

export type Session = {
  id: number;
  skill: string;
  date: string;
  hours: number;
  status: "scheduled" | "completed" | "issue";
  role: "teacher" | "student";
  my_ack: boolean;
  rated: boolean;
  other_name: string;
  other_email: string;
  other_phone: string;
};

export type Transaction = { id: number; amount: number; reason: string; date: string };

export type SkillInfo = { name: string; rating: number | null; reviews: number };

export type ProfileCard = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  teach: SkillInfo[];
  learn: SkillInfo[];
};

export async function api<T = any>(url: string, method = "GET", body?: object): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong");
  return data;
}
