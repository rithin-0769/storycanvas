import { getEffectiveUserId } from "@/lib/auth";
import { deleteWorldById, getWorldById, updateWorld } from "@/lib/worlds-store";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

function parseId(value: string) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(_: Request, { params }: Context) {
  const id = parseId((await params).id);
  if (!id) return Response.json({ error: "Invalid world id" }, { status: 400 });
  const userId = await getEffectiveUserId();
  const world = await getWorldById(id, userId);
  return world ? Response.json(world) : Response.json({ error: "World not found" }, { status: 404 });
}

export async function PATCH(request: Request, { params }: Context) {
  const id = parseId((await params).id);
  if (!id) return Response.json({ error: "Invalid world id" }, { status: 400 });
  const userId = await getEffectiveUserId();
  const body = await request.json();
  const allowed = {
    ...(typeof body.title === "string" ? { title: body.title.trim() || "Untitled World" } : {}),
    ...(typeof body.genre === "string" ? { genre: body.genre } : {}),
    ...(typeof body.description === "string" ? { description: body.description } : {}),
    ...(typeof body.coverColor === "string" ? { coverColor: body.coverColor } : {}),
    ...(body.canvas && Array.isArray(body.canvas.nodes) && Array.isArray(body.canvas.edges) ? { canvas: body.canvas } : {}),
  };
  const updated = await updateWorld(id, allowed, userId);
  return updated ? Response.json(updated) : Response.json({ error: "World not found" }, { status: 404 });
}

export async function DELETE(_: Request, { params }: Context) {
  const id = parseId((await params).id);
  if (!id) return Response.json({ error: "Invalid world id" }, { status: 400 });
  const userId = await getEffectiveUserId();
  const deleted = await deleteWorldById(id, userId);
  return deleted ? Response.json({ ok: true }) : Response.json({ error: "World not found" }, { status: 404 });
}
