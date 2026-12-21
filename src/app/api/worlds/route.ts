import { getEffectiveUserId } from "@/lib/auth";
import { createWorld, listWorlds } from "@/lib/worlds-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const userId = await getEffectiveUserId();
  const rows = await listWorlds(userId);
  return Response.json(rows);
}

export async function POST(request: Request) {
  const userId = await getEffectiveUserId();
  const body = await request.json();
  const title = String(body.title ?? "Untitled World").trim() || "Untitled World";
  const created = await createWorld(
    {
      title,
      genre: String(body.genre ?? "Fantasy"),
      description: String(body.description ?? "A new world waiting to be discovered."),
      coverColor: String(body.coverColor ?? "violet"),
    },
    userId,
  );
  return Response.json(created, { status: 201 });
}
