export type GameUpdateStatus =
  | "draft"
  | "rolling-out"
  | "paused"
  | "completed"
  | "rolled-back";

export type GameUpdate = {
  id: number;
  version: string;
  title: string;
  environment: "dev" | "staging" | "production";
  status: GameUpdateStatus;
  progress: number;
  releaseNotes: string;
  createdBy: string;
  createdAt: string;
};

let mockUpdates: GameUpdate[] = [
  {
    id: 1,
    version: "v2.4.1",
    title: "Galactic Wars Balance Patch",
    environment: "production",
    status: "rolling-out",
    progress: 64,
    releaseNotes:
      "Weapon balance changes, matchmaking improvements, and server stability fixes.",
    createdBy: "GameOps Admin",
    createdAt: "2026-07-09 10:30",
  },
  {
    id: 2,
    version: "v2.5.0-beta",
    title: "New Arena Map Beta",
    environment: "staging",
    status: "draft",
    progress: 0,
    releaseNotes:
      "Adds a new multiplayer arena map, updated spawn logic, and UI improvements.",
    createdBy: "Release Manager",
    createdAt: "2026-07-09 12:15",
  },
  {
    id: 3,
    version: "v2.3.9",
    title: "Emergency Stability Hotfix",
    environment: "production",
    status: "completed",
    progress: 100,
    releaseNotes:
      "Fixed server disconnects, reduced crash rate, and improved region failover.",
    createdBy: "SRE Team",
    createdAt: "2026-07-08 18:45",
  },
];

export async function getGameUpdates(): Promise<GameUpdate[]> {
  return Promise.resolve(mockUpdates);
}

export async function startRollout(id: number): Promise<GameUpdate | null> {
  return updateGameUpdate(id, {
    status: "rolling-out",
    progress: 10,
  });
}

export async function pauseRollout(id: number): Promise<GameUpdate | null> {
  return updateGameUpdate(id, {
    status: "paused",
  });
}

export async function resumeRollout(id: number): Promise<GameUpdate | null> {
  return updateGameUpdate(id, {
    status: "rolling-out",
  });
}

export async function completeRollout(id: number): Promise<GameUpdate | null> {
  return updateGameUpdate(id, {
    status: "completed",
    progress: 100,
  });
}

export async function rollbackUpdate(id: number): Promise<GameUpdate | null> {
  return updateGameUpdate(id, {
    status: "rolled-back",
    progress: 0,
  });
}

export async function tickGameUpdates(): Promise<GameUpdate[]> {
  mockUpdates = mockUpdates.map((update) => {
    if (update.status !== "rolling-out") return update;

    const nextProgress = Math.min(
      100,
      update.progress + Math.floor(5 + Math.random() * 15)
    );

    return {
      ...update,
      progress: nextProgress,
      status: nextProgress >= 100 ? "completed" : "rolling-out",
    };
  });

  return Promise.resolve(mockUpdates);
}

async function updateGameUpdate(
  id: number,
  updates: Partial<GameUpdate>
): Promise<GameUpdate | null> {
  mockUpdates = mockUpdates.map((update) =>
    update.id === id ? { ...update, ...updates } : update
  );

  return mockUpdates.find((update) => update.id === id) ?? null;
}