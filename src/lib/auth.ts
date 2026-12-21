import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";

export const SESSION_COOKIE = "storycanvas_session";
const USERS_PATH = path.join(process.cwd(), ".next", "storycanvas-local-users.json");

export type SessionUser = {
  id: number;
  email: string;
  name: string;
};

type LocalUserRecord = SessionUser & {
  passwordHash: string;
  createdAt: string;
};

function getAuthSecret() {
  return process.env.AUTH_SECRET || process.env.VERCEL_OIDC_TOKEN || "storycanvas-local-dev-secret";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function createSessionToken(user: SessionUser): string {
  const payload = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + 1000 * 60 * 60 * 24 * 14 })).toString("base64url");
  const sig = crypto.createHmac("sha256", getAuthSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", getAuthSecret()).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof parsed.exp === "number" && parsed.exp < Date.now()) return null;
    if (typeof parsed.id === "number" && typeof parsed.email === "string" && typeof parsed.name === "string") {
      return { id: parsed.id, email: parsed.email, name: parsed.name };
    }
  } catch {
    return null;
  }
  return null;
}

const globalForUsers = globalThis as typeof globalThis & {
  __storycanvasLocalUsers?: LocalUserRecord[];
};

function readLocalUsers(): LocalUserRecord[] {
  if (globalForUsers.__storycanvasLocalUsers) return globalForUsers.__storycanvasLocalUsers;
  try {
    if (fs.existsSync(USERS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(USERS_PATH, "utf8"));
      if (Array.isArray(parsed)) {
        globalForUsers.__storycanvasLocalUsers = parsed;
        return parsed;
      }
    }
  } catch {
    // Ignore read error
  }
  globalForUsers.__storycanvasLocalUsers = [];
  return [];
}

function writeLocalUsers(records: LocalUserRecord[]) {
  globalForUsers.__storycanvasLocalUsers = records;
  try {
    fs.mkdirSync(path.dirname(USERS_PATH), { recursive: true });
    fs.writeFileSync(USERS_PATH, JSON.stringify(records, null, 2), "utf8");
  } catch {
    // In-memory store remains active
  }
}

export async function registerUser(name: string, email: string, password: string): Promise<{ user?: SessionUser; error?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const cleanName = name.trim() || normalizedEmail.split("@")[0] || "Author";
  if (!normalizedEmail || !normalizedEmail.includes("@")) return { error: "Please enter a valid email address." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };

  const passwordHash = hashPassword(password);

  if (db) {
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (existing.length) return { error: "An account with this email already exists." };
    const [created] = await db
      .insert(users)
      .values({ email: normalizedEmail, name: cleanName, passwordHash })
      .returning({ id: users.id, email: users.email, name: users.name });
    return { user: created };
  }

  const records = readLocalUsers();
  if (records.some((u) => u.email === normalizedEmail)) {
    return { error: "An account with this email already exists." };
  }
  const nextId = records.reduce((max, u) => Math.max(max, u.id), 0) + 1;
  const created: LocalUserRecord = {
    id: nextId,
    email: normalizedEmail,
    name: cleanName,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  writeLocalUsers([...records, created]);
  return { user: { id: created.id, email: created.email, name: created.name } };
}

export async function authenticateUser(email: string, password: string): Promise<{ user?: SessionUser; error?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) return { error: "Email and password are required." };

  if (db) {
    const [found] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      return { error: "Invalid email or password." };
    }
    return { user: { id: found.id, email: found.email, name: found.name } };
  }

  const records = readLocalUsers();
  const found = records.find((u) => u.email === normalizedEmail);
  if (!found || !verifyPassword(password, found.passwordHash)) {
    return { error: "Invalid email or password." };
  }
  return { user: { id: found.id, email: found.email, name: found.name } };
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export async function getEffectiveUserId(): Promise<string> {
  const user = await getSessionUser();
  return user ? `user:${user.id}` : "demo-user";
}
