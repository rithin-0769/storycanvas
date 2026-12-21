import WorldCanvas from "@/components/world-canvas";
import { getEffectiveUserId } from "@/lib/auth";
import { getWorldById } from "@/lib/worlds-store";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function WorldPage({ params }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const userId = await getEffectiveUserId();
  const world = await getWorldById(id, userId);
  if (!world) notFound();

  return (
    <WorldCanvas
      world={{
        id: world.id,
        title: world.title,
        genre: world.genre,
        description: world.description,
        canvas: world.canvas as Parameters<typeof WorldCanvas>[0]["world"]["canvas"],
      }}
    />
  );
}
