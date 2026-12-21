import type { Edge, Node } from "@xyflow/react";

export type EntityType = "city" | "region" | "landmark" | "faction" | "ruin" | "port" | "character";

export type ActId = "inbox" | "act1" | "act2" | "act3";

export type StoryNodeData = {
  label: string;
  subtitle: string;
  type: EntityType;
  climate?: string;
  population?: string;
  ruler?: string;
  description?: string;
  tags?: string[];
  avatar?: string;
  status?: string;
  act?: ActId;
  tension?: number;
  sceneCode?: string;
  pov?: string;
  wordCount?: number;
  [key: string]: unknown;
};

export type StoryNode = Node<StoryNodeData, "story">;
export type StoryEdge = Edge;

export const entityMeta: Record<EntityType, { label: string; color: string }> = {
  city: { label: "City", color: "#E2B86B" },
  region: { label: "Region", color: "#6EA68A" },
  landmark: { label: "Landmark", color: "#D46A5B" },
  faction: { label: "Faction", color: "#6F8EB5" },
  ruin: { label: "Ruin", color: "#9CA0AA" },
  port: { label: "Port", color: "#6F8EB5" },
  character: { label: "Character", color: "#D46A5B" },
};

export const starterNodes: StoryNode[] = [
  {
    id: "n-emberfall",
    type: "story",
    position: { x: 410, y: 255 },
    data: {
      label: "Emberfall",
      subtitle: "Capital City",
      type: "city",
      climate: "Temperate, ash-touched",
      population: "84,000",
      ruler: "Queen Seraphine III",
      status: "Outlined",
      act: "act1",
      tension: 6,
      sceneCode: "1.01",
      pov: "Seraphine",
      wordCount: 1850,
      tags: ["Crown", "Trade Hub"],
      description: "A many-tiered capital raised around the last living ember of an ancient star.",
    },
  },
  {
    id: "n-whisperwood",
    type: "story",
    position: { x: 85, y: 80 },
    data: {
      label: "The Whisperwood",
      subtitle: "Ancient Forest",
      type: "region",
      climate: "Cool and mist-laden",
      population: "Unknown",
      ruler: "The Verdant Court",
      status: "Idea",
      act: "act1",
      tension: 4,
      sceneCode: "1.02",
      pov: "Lyra",
      wordCount: 1200,
      tags: ["Fey", "Mystic"],
      description: "A listening forest where paths shift beneath silver leaves.",
    },
  },
  {
    id: "n-ironhold",
    type: "story",
    position: { x: 775, y: 62 },
    data: {
      label: "Ironhold",
      subtitle: "Mountain Fortress",
      type: "landmark",
      climate: "Alpine",
      population: "12,400",
      ruler: "Warden Kael Voss",
      status: "Drafting",
      act: "act2",
      tension: 8,
      sceneCode: "2.01",
      pov: "Kael",
      wordCount: 2400,
      tags: ["Bastion", "Border"],
      description: "A black-stone fortress guarding the only pass through the northern teeth.",
    },
  },
  {
    id: "n-ashen",
    type: "story",
    position: { x: 820, y: 408 },
    data: {
      label: "Ashen Coast",
      subtitle: "Coastal Region",
      type: "region",
      climate: "Windy and volcanic",
      population: "31,000",
      ruler: "The Salt Council",
      status: "Outlined",
      act: "act2",
      tension: 7,
      sceneCode: "2.04",
      pov: "Seraphine",
      wordCount: 1600,
      tags: ["Coast", "Storms"],
      description: "A dark coast of glass beaches, lighthouse monasteries, and storm ports.",
    },
  },
  {
    id: "n-starfall",
    type: "story",
    position: { x: 116, y: 470 },
    data: {
      label: "Starfall Ruins",
      subtitle: "Ancient Ruins",
      type: "ruin",
      climate: "Dry highlands",
      population: "Uninhabited",
      ruler: "None",
      status: "Revised",
      act: "act3",
      tension: 9,
      sceneCode: "3.01",
      pov: "Kael",
      wordCount: 2950,
      tags: ["Observatory", "Relic"],
      description: "Broken observatories that still turn toward constellations no longer in the sky.",
    },
  },
];

export const starterEdges: StoryEdge[] = [
  { id: "e1", source: "n-whisperwood", target: "n-emberfall", label: "Old King’s Road", type: "smoothstep", animated: true },
  { id: "e2", source: "n-ironhold", target: "n-emberfall", label: "Iron Road", type: "smoothstep" },
  { id: "e3", source: "n-emberfall", target: "n-ashen", label: "Trade Route", type: "smoothstep", animated: true },
  { id: "e4", source: "n-starfall", target: "n-emberfall", label: "Pilgrim’s Way", type: "smoothstep" },
];

export function starterCanvas() {
  return { nodes: starterNodes, edges: starterEdges };
}

type TemplateNode = {
  ref: string;
  x: number;
  y: number;
  data: StoryNodeData;
};

type TemplateEdge = { from: string; to: string; label: string; animated?: boolean };

export type WorldTemplate = {
  id: string;
  name: string;
  tagline: string;
  accent: string;
  nodes: TemplateNode[];
  edges: TemplateEdge[];
};

export const worldTemplates: WorldTemplate[] = [
  {
    id: "fantasy-realm",
    name: "Classic Fantasy Realm",
    tagline: "A capital citadel, enchanted forest, mountain keep, and ancient ruins.",
    accent: "#d99a56",
    nodes: [
      {
        ref: "capital",
        x: 410,
        y: 255,
        data: {
          label: "Emberfall",
          subtitle: "Capital City",
          type: "city",
          climate: "Temperate, ash-touched",
          population: "84,000",
          ruler: "Queen Seraphine III",
          status: "Capital",
          tags: ["Crown", "Trade Hub"],
          description: "A many-tiered capital raised around the last living ember of an ancient star.",
        },
      },
      {
        ref: "forest",
        x: 85,
        y: 80,
        data: {
          label: "The Whisperwood",
          subtitle: "Ancient Forest",
          type: "region",
          climate: "Cool and mist-laden",
          population: "Unknown",
          ruler: "The Verdant Court",
          status: "Protected",
          tags: ["Fey", "Mystic"],
          description: "A listening forest where paths shift beneath silver leaves.",
        },
      },
      {
        ref: "keep",
        x: 775,
        y: 62,
        data: {
          label: "Ironhold",
          subtitle: "Mountain Fortress",
          type: "landmark",
          climate: "Alpine",
          population: "12,400",
          ruler: "Warden Kael Voss",
          status: "Fortified",
          tags: ["Bastion", "Border"],
          description: "A black-stone fortress guarding the only pass through the northern teeth.",
        },
      },
      {
        ref: "ruins",
        x: 116,
        y: 450,
        data: {
          label: "Starfall Ruins",
          subtitle: "Ancient Ruins",
          type: "ruin",
          climate: "Dry highlands",
          population: "Uninhabited",
          ruler: "None",
          status: "Abandoned",
          tags: ["Observatory", "Relic"],
          description: "Broken observatories that still turn toward constellations no longer in the sky.",
        },
      },
    ],
    edges: [
      { from: "forest", to: "capital", label: "Old King's Road", animated: true },
      { from: "keep", to: "capital", label: "Iron Road" },
      { from: "ruins", to: "capital", label: "Pilgrim's Way" },
    ],
  },
  {
    id: "scifi-system",
    name: "Frontier Star System",
    tagline: "Orbital stations, asteroid belts, and rival syndicates at the rim.",
    accent: "#60a5fa",
    nodes: [
      {
        ref: "hub",
        x: 420,
        y: 250,
        data: {
          label: "Veyra Prime",
          subtitle: "Orbital Spire",
          type: "city",
          climate: "Climate-Controlled",
          population: "2.4M",
          ruler: "Directorate Council",
          status: "Active",
          tags: ["Core", "Zero-G"],
          description: "A spinning ring-city anchored above a dying blue giant.",
        },
      },
      {
        ref: "dock",
        x: 100,
        y: 120,
        data: {
          label: "Cinder Dock",
          subtitle: "Hyperlane Port",
          type: "port",
          climate: "Pressurized",
          population: "180,000",
          ruler: "Free Pilots Guild",
          status: "Bustling",
          tags: ["Smugglers", "Fuel"],
          description: "Refueling gantries and black-market hangars welded to a captured comet.",
        },
      },
      {
        ref: "syndicate",
        x: 750,
        y: 130,
        data: {
          label: "Obsidian Accord",
          subtitle: "Shadow Syndicate",
          type: "faction",
          climate: "Encrypted",
          population: "4,200",
          ruler: "The Broker",
          status: "Covert",
          tags: ["Intel", "Mercenary"],
          description: "A neural-linked guild controlling data relays across the outer rim.",
        },
      },
      {
        ref: "derelict",
        x: 430,
        y: 470,
        data: {
          label: "Ark Erebus",
          subtitle: "Derelict Vessel",
          type: "ruin",
          climate: "Vacuum",
          population: "0",
          ruler: "None",
          status: "Quarantined",
          tags: ["Hazard", "Pre-Collapse"],
          description: "A silent generation ship drifting in a slow, decaying orbit.",
        },
      },
    ],
    edges: [
      { from: "dock", to: "hub", label: "Cargo Transit", animated: true },
      { from: "syndicate", to: "hub", label: "Cold War" },
      { from: "hub", to: "derelict", label: "Salvage Vector" },
    ],
  },
  {
    id: "coastal-network",
    name: "Archipelago & Trade Sea",
    tagline: "Island city-states, storm ports, and secret maritime pacts.",
    accent: "#34d399",
    nodes: [
      {
        ref: "port",
        x: 380,
        y: 250,
        data: {
          label: "Tidewatch",
          subtitle: "Grand Harbor",
          type: "port",
          climate: "Salt-mist & temperate",
          population: "52,000",
          ruler: "Harbormaster Vance",
          status: "Thriving",
          tags: ["Naval", "Spice"],
          description: "A terraced harbor carved into white sea cliffs, lit by green storm-lanterns.",
        },
      },
      {
        ref: "isle",
        x: 100,
        y: 120,
        data: {
          label: "The Glass Atoll",
          subtitle: "Volcanic Archipelago",
          type: "region",
          climate: "Humid & stormy",
          population: "9,500",
          ruler: "Tidecallers",
          status: "Volatile",
          tags: ["Reefs", "Arcane"],
          description: "Shifting coral rings where lightning strikes turn sand to obsidian.",
        },
      },
      {
        ref: "beacon",
        x: 700,
        y: 220,
        data: {
          label: "Sunken Lighthouse",
          subtitle: "Tidal Landmark",
          type: "landmark",
          climate: "Gale winds",
          population: "12",
          ruler: "Keepers of the Flame",
          status: "Active",
          tags: ["Beacon", "Lore"],
          description: "An ancient brass tower that rises only at low tide.",
        },
      },
    ],
    edges: [
      { from: "isle", to: "port", label: "Spice Route", animated: true },
      { from: "port", to: "beacon", label: "Pilgrim Ferry" },
    ],
  },
];

export function instantiateTemplate(template: WorldTemplate): { nodes: StoryNode[]; edges: StoryEdge[] } {
  const seed = Date.now();
  const idMap = new Map<string, string>();
  const nodes: StoryNode[] = template.nodes.map((item, index) => {
    const id = `n-${seed}-${index}`;
    idMap.set(item.ref, id);
    return {
      id,
      type: "story",
      position: { x: item.x, y: item.y },
      data: { ...item.data },
    };
  });
  const edges: StoryEdge[] = template.edges
    .filter((edge) => idMap.has(edge.from) && idMap.has(edge.to))
    .map((edge, index) => ({
      id: `e-${seed}-${index}`,
      source: idMap.get(edge.from)!,
      target: idMap.get(edge.to)!,
      label: edge.label,
      type: "storyConnection",
      animated: edge.animated,
    }));
  return { nodes, edges };
}

const genreNameParts: Record<string, Record<EntityType, string[]>> = {
  "Science Fiction": {
    city: ["Neo-Veridia", "Ares Station", "Sector 4", "Outpost Delta", "Titan's Reach", "Ceres Prime"],
    region: ["The Asteroid Belt", "Kuiper Expanse", "The Dead Zone", "Sirius Sector", "Helios Core"],
    landmark: ["The Dyson Sphere", "Abandoned Relays", "The Plasma Storm", "Crashed Dreadnought", "The Singularity Point"],
    faction: ["Terran Federation", "The Syndicate", "Starborn Alliance", "Void Scavengers"],
    ruin: ["Derelict Cruiser", "Ruined Colony", "The Shattered Array", "Dead Station"],
    port: ["Orbital Dock", "Space Elevator Base", "Hyperlane Hub", "Smuggler's Cove"],
    character: ["Dr. Aris Thorne", "Commander Shepard", "Jax 'Glitch' Vane", "Elara Sol", "Captain Reiss", "Zane"],
  },
  "Epic Fantasy": {
    city: ["Ravenmoor", "Goldvale", "Duskhaven", "Fenwick", "Highreach", "Thornbury"],
    region: ["The Pale Reaches", "Mirewood", "The Ashlands", "Frostmere Vale", "The Hollow Downs"],
    landmark: ["The Iron Gate", "Weeping Falls", "The Old Beacon", "Giant's Rest", "The Broken Arch"],
    faction: ["The Crimson Hand", "Order of the Veil", "The Free Companies", "House Vanmoor"],
    ruin: ["Blackmere Ruins", "The Fallen Temple", "Ossary Deep", "The Ghost Bastion"],
    port: ["Windward Dock", "Copperbay", "The Long Wharf", "Saltcliff"],
    character: ["Aria Sunstrike", "Kaelen", "Thane of Fenwick", "Elara", "Garrick", "Seraphina"],
  },
  "Dark Fantasy": {
    city: ["Gloomhaven", "Blackridge", "Murkwell", "Shadowfall", "Grimhold"],
    region: ["The Cursed Moors", "Blightwood", "The Wasting Marshes", "Bloodfen"],
    landmark: ["The Weeping Obelisk", "The Bone Spine", "Traitor's Mount"],
    faction: ["Cult of the Worm", "The Silent Brethren", "Bloodsworn"],
    ruin: ["The Desecrated Abbey", "Ruins of Aethelgard", "The Shattered Keep"],
    port: ["Smuggler's Rot", "Deadman's Bay", "The Gloomy Wharf"],
    character: ["Vane the Betrayer", "Lady Morwen", "Ghul", "Silas The Mad"],
  },
  "Urban Fantasy": {
    city: ["New York (Hidden)", "London Under", "The Shroud City", "Neon Veil"],
    region: ["The Warrens", "The Sub-Way", "Vampire District", "Fae Territory"],
    landmark: ["The Clocktower", "Grand Central Nexus", "The Midnight Market"],
    faction: ["The Night Watch", "Coven of the Moon", "The Lycan Brotherhood"],
    ruin: ["The Abandoned Subway", "The Forgotten Factory", "Burned Asylum"],
    port: ["Pier 9 (Hidden)", "The Ghost Ferries", "Shadow Docks"],
    character: ["Detective Vance", "Lilith", "Rowan (Warlock)", "Marcus (Vampire)"],
  },
  "Weird West": {
    city: ["Dust Creek", "Redwater", "Tumbleweed", "Gallows Hill"],
    region: ["The Badlands", "The Painted Desert", "Scorched Earth"],
    landmark: ["Devil's Anvil", "The Hanging Tree", "Snakebite Canyon"],
    faction: ["The Pinkertons", "Cult of the Horned Snake", "The Outlaws"],
    ruin: ["Abandoned Mine", "Ghost Town", "The Burned Mission"],
    port: ["Muddy Banks", "Steamboat Wreck", "River End"],
    character: ["Wyatt", "Silas 'Snake-Eye'", "Calamity Jane", "Preacher Ezekiel"],
  }
};

const defaultNameParts = genreNameParts["Epic Fantasy"];

const genreClimates: Record<string, string[]> = {
  "Science Fiction": ["Vacuum", "Artificial, Climate-Controlled", "Toxic Atmosphere", "Frozen Wasteland", "Desert, High-Radiation"],
  "Epic Fantasy": ["Temperate", "Cold and foggy", "Arid highlands", "Humid and green", "Storm-battered", "Frozen"],
  "Dark Fantasy": ["Oppressive, dark", "Constant freezing rain", "Stagnant marsh", "Dead ash-falls"],
  "Urban Fantasy": ["Smoggy", "Endless rain", "Neon-lit fog", "Unnaturally cold"],
  "Weird West": ["Scorching sun", "Dust storms", "Arid", "Dry and windy"]
};

function pick<T>(list: T[]) {
  return list[Math.floor(Math.random() * list.length)];
}

export function quickFillCanvas(count = 5, genre?: string) {
  const parts = (genre && genreNameParts[genre]) ? genreNameParts[genre] : defaultNameParts;
  const climatesList = (genre && genreClimates[genre]) ? genreClimates[genre] : genreClimates["Epic Fantasy"];
  const types: EntityType[] = ["city", "region", "landmark", "faction", "ruin", "port", "character"];
  const seed = Date.now();
  
  const nodes: StoryNode[] = Array.from({ length: count }).map((_, index) => {
    const type = index === 0 ? "city" : pick(types);
    const meta = entityMeta[type];
    const angle = (index / count) * Math.PI * 2;
    return {
      id: `n-${seed}-${index}`,
      type: "story",
      position: { x: 430 + Math.cos(angle) * 300, y: 280 + Math.sin(angle) * 200 },
      data: {
        label: pick(parts[type]),
        subtitle: meta.label,
        type,
        climate: pick(climatesList),
        population: type === "character" ? "1" : (type === "ruin" || type === "faction" ? "Unknown" : `${Math.floor(3 + Math.random() * 90)},000`),
        ruler: type === "character" ? undefined : "Unknown",
        description: "",
      },
    };
  });
  const edges: StoryEdge[] = nodes.slice(1).map((node, index) => ({
    id: `e-${seed}-${index}`,
    source: nodes[0].id,
    target: node.id,
    label: "Route",
    type: "smoothstep",
    animated: index % 2 === 0,
  }));
  return { nodes, edges };
}
