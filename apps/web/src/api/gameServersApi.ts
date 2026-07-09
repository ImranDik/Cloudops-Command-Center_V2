export type GameServerStatus =
  | "online"
  | "degraded"
  | "maintenance"
  | "offline";

export type GameServer = {
  id: number;
  name: string;
  region: string;
  status: GameServerStatus;
  playersOnline: number;
  activeMatches: number;
  cpuUsage: number;
  memoryUsage: number;
  version: string;
};

let mockServers: GameServer[] = [
  {
    id: 1,
    name: "OCE-01",
    region: "OCE",
    status: "online",
    playersOnline: 1240,
    activeMatches: 84,
    cpuUsage: 42,
    memoryUsage: 58,
    version: "v2.4.1",
  },
  {
    id: 2,
    name: "NA-03",
    region: "NA",
    status: "degraded",
    playersOnline: 3820,
    activeMatches: 221,
    cpuUsage: 81,
    memoryUsage: 76,
    version: "v2.4.1",
  },
  {
    id: 3,
    name: "EU-02",
    region: "EU",
    status: "online",
    playersOnline: 2984,
    activeMatches: 177,
    cpuUsage: 55,
    memoryUsage: 64,
    version: "v2.4.1",
  },
  {
    id: 4,
    name: "ASIA-01",
    region: "ASIA",
    status: "maintenance",
    playersOnline: 0,
    activeMatches: 0,
    cpuUsage: 12,
    memoryUsage: 22,
    version: "v2.4.0",
  },
];

export async function getGameServers(): Promise<GameServer[]> {
  return Promise.resolve(mockServers);
}

export async function restartServer(id: number): Promise<GameServer | null> {
  return updateGameServer(id, {
    status: "online",
    playersOnline: randomBetween(800, 2500),
    activeMatches: randomBetween(40, 160),
    cpuUsage: randomBetween(25, 45),
    memoryUsage: randomBetween(35, 55),
  });
}

export async function maintenanceServer(id: number): Promise<GameServer | null> {
  return updateGameServer(id, {
    status: "maintenance",
    playersOnline: 0,
    activeMatches: 0,
    cpuUsage: 10,
    memoryUsage: 20,
  });
}

export async function drainServer(id: number): Promise<GameServer | null> {
  const server = mockServers.find((item) => item.id === id);

  if (!server) return null;

  return updateGameServer(id, {
    status: "degraded",
    playersOnline: Math.floor(server.playersOnline * 0.35),
    activeMatches: Math.floor(server.activeMatches * 0.35),
    cpuUsage: Math.max(15, Math.floor(server.cpuUsage * 0.5)),
    memoryUsage: Math.max(20, Math.floor(server.memoryUsage * 0.6)),
  });
}

export async function shutdownServer(id: number): Promise<GameServer | null> {
  return updateGameServer(id, {
    status: "offline",
    playersOnline: 0,
    activeMatches: 0,
    cpuUsage: 0,
    memoryUsage: 0,
  });
}

export async function tickServers(): Promise<GameServer[]> {
  mockServers = mockServers.map((server) => fluctuateServerMetrics(server));
  return Promise.resolve(mockServers);
}

async function updateGameServer(
  id: number,
  updates: Partial<GameServer>
): Promise<GameServer | null> {
  mockServers = mockServers.map((server) =>
    server.id === id ? { ...server, ...updates } : server
  );

  return mockServers.find((server) => server.id === id) ?? null;
}

function fluctuateServerMetrics(server: GameServer): GameServer {
  if (server.status === "offline") {
    return {
      ...server,
      playersOnline: 0,
      activeMatches: 0,
      cpuUsage: 0,
      memoryUsage: 0,
    };
  }

  if (server.status === "maintenance") {
    return {
      ...server,
      playersOnline: 0,
      activeMatches: 0,
      cpuUsage: randomBetween(8, 18),
      memoryUsage: randomBetween(18, 28),
    };
  }

  if (server.status === "degraded") {
    return {
      ...server,
      playersOnline: clamp(
        server.playersOnline + randomBetween(-50, 25),
        0,
        2500
      ),
      activeMatches: clamp(
        server.activeMatches + randomBetween(-8, 4),
        0,
        150
      ),
      cpuUsage: randomBetween(55, 90),
      memoryUsage: randomBetween(50, 85),
    };
  }

  return {
    ...server,
    playersOnline: clamp(
      server.playersOnline + randomBetween(-80, 120),
      100,
      5000
    ),
    activeMatches: clamp(
      server.activeMatches + randomBetween(-10, 14),
      10,
      300
    ),
    cpuUsage: randomBetween(25, 70),
    memoryUsage: randomBetween(35, 75),
  };
}

function randomBetween(min: number, max: number) {
  return Math.floor(min + Math.random() * (max - min + 1));
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}