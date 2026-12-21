import { cookies } from "next/headers";
import { authenticateUser, createSessionToken, registerUser, SESSION_COOKIE } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json();
  const mode = String(body.mode ?? "login");
  const email = String(body.email ?? "");
  const password = String(body.password ?? "");
  const name = String(body.name ?? "");

  const result = mode === "register" ? await registerUser(name, email, password) : await authenticateUser(email, password);
  if (result.error || !result.user) {
    return Response.json({ error: result.error || "Authentication failed." }, { status: 401 });
  }

  const token = createSessionToken(result.user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });

  return Response.json({ user: result.user });
}
