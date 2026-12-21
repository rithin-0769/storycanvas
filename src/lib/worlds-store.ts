import fs from "node:fs";
import path from "node:path";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { worlds } from "@/db/schema";
import { instantiateTemplate, starterCanvas, worldTemplates, type StoryEdge, type StoryNode } from "@/lib/story-data";

const STORE_PATH = path.join(process.cwd(), ".next", "storycanvas-local-worlds.json");

export type WorldRecord = {
  id: number;
  userId: string;
  title: string;
  genre: string;
  description: string;
  coverColor: string;
  canvas: { nodes: StoryNode[]; edges: StoryEdge[] };
  createdAt: string;
  updatedAt: string;
};

const byId = (id: string) => worldTemplates.find((template) => template.id === id)!;

function buildSeedSamples(userId: string, startId = 1): WorldRecord[] {
  const now = Date.now();
  const samples = [
    {
      title: "The Ember Kingdoms",
      genre: "Epic Fantasy",
      description: "A realm of ash-bound crowns, sentient forests, and forgotten stars.",
      coverColor: "ember",
      canvas: starterCanvas(),
    },
    {
      title: "Orbits of Veyra",
      genre: "Science Fiction",
      description: "Frontier colonies circle a dying blue giant at the edge of known space.",
      coverColor: "cosmos",
      canvas: instantiateTemplate(byId("scifi-system")),
    },
    {
      title: "Salt & Silver",
      genre: "Dark Fantasy",
      description: "Island city-states bargain with old gods beneath the midnight tide.",
      coverColor: "ocean",
      canvas: instantiateTemplate(byId("coastal-network")),
    },
    {
      title: "The Hollow Meridian",
      genre: "Weird West",
      description: "A broken railway crosses towns erased from every map but one.",
      coverColor: "desert",
      canvas: instantiateTemplate(byId("fantasy-realm")),
    },
  ];

  return samples.map((item, idx) => {
    const ts = new Date(now - idx * 3600_000).toISOString();
    return {
      id: startId + idx,
      userId,
      ...item,
      createdAt: ts,
      updatedAt: ts,
    };
  });
}

const globalForStore = globalThis as typeof globalThis & {
  __storycanvasLocalWorlds?: WorldRecord[];
};

function readLocalStore(): WorldRecord[] {
  if (globalForStore.__storycanvasLocalWorlds) {
    return globalForStore.__storycanvasLocalWorlds;
  }
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, "utf8"));
      if (Array.isArray(parsed) && parsed.length > 0) {
        globalForStore.__storycanvasLocalWorlds = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh seed
  }
  const seeded = buildSeedSamples("demo-user", 1);
  writeLocalStore(seeded);
  return seeded;
}

function writeLocalStore(records: WorldRecord[]) {
  globalForStore.__storycanvasLocalWorlds = records;
  try {
    fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(records, null, 2), "utf8");
  } catch {
    // In-memory store remains active
  }
}

export async function listWorlds(userId = "demo-user") {
  if (db) {
    let rows = await db.select().from(worlds).where(eq(worlds.userId, userId)).orderBy(desc(worlds.updatedAt));
    if (!rows.length) {
      const seeded = buildSeedSamples(userId, 1);
      rows = await db
        .insert(worlds)
        .values(
          seeded.map((item) => ({
            userId,
            title: item.title,
            genre: item.genre,
            description: item.description,
            coverColor: item.coverColor,
            canvas: item.canvas,
          })),
        )
        .returning();
    }
    return rows;
  }

  const records = readLocalStore();
  let userRows = records.filter((w) => w.userId === userId);
  if (!userRows.length) {
    const nextId = records.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const seeded = buildSeedSamples(userId, nextId);
    writeLocalStore([...seeded, ...records]);
    userRows = seeded;
  }
  return [...userRows].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export async function getWorldById(id: number, userId = "demo-user") {
  if (db) {
    const [world] = await db.select().from(worlds).where(and(eq(worlds.id, id), eq(worlds.userId, userId))).limit(1);
    return world ?? null;
  }
  return readLocalStore().find((w) => w.id === id && w.userId === userId) ?? null;
}

export async function createWorld(
  input: {
    title: string;
    genre: string;
    description: string;
    coverColor: string;
  },
  userId = "demo-user",
) {
  if (db) {
    const [created] = await db
      .insert(worlds)
      .values({
        userId,
        title: input.title,
        genre: input.genre,
        description: input.description,
        coverColor: input.coverColor,
        canvas: { nodes: [], edges: [] },
      })
      .returning();
    return created;
  }

  const records = readLocalStore();
  const nextId = records.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  const now = new Date().toISOString();
  const created: WorldRecord = {
    id: nextId,
    userId,
    title: input.title,
    genre: input.genre,
    description: input.description,
    coverColor: input.coverColor,
    canvas: { nodes: [], edges: [] },
    createdAt: now,
    updatedAt: now,
  };
  writeLocalStore([created, ...records]);
  return created;
}

export async function updateWorld(
  id: number,
  patch: Partial<Pick<WorldRecord, "title" | "genre" | "description" | "coverColor" | "canvas">>,
  userId = "demo-user",
) {
  if (db) {
    const [updated] = await db
      .update(worlds)
      .set({ ...patch, updatedAt: new Date() })
      .where(and(eq(worlds.id, id), eq(worlds.userId, userId)))
      .returning();
    return updated ?? null;
  }

  const records = readLocalStore();
  const index = records.findIndex((w) => w.id === id && w.userId === userId);
  if (index === -1) return null;
  const updated: WorldRecord = {
    ...records[index],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  const next = [...records];
  next[index] = updated;
  writeLocalStore(next);
  return updated;
}

export async function deleteWorldById(id: number, userId = "demo-user") {
  if (db) {
    const [deleted] = await db
      .delete(worlds)
      .where(and(eq(worlds.id, id), eq(worlds.userId, userId)))
      .returning({ id: worlds.id });
    return Boolean(deleted);
  }

  const records = readLocalStore();
  const filtered = records.filter((w) => !(w.id === id && w.userId === userId));
  if (filtered.length === records.length) return false;
  writeLocalStore(filtered);
  return true;
}
