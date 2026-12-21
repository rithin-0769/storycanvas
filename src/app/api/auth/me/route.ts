import { isNeonConfigured } from "@/db";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  return Response.json({
    user,
    dbMode: isNeonConfigured ? "neon-postgres" : "local",
  });
}
