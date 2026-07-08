export type GameServerStatus = "online" | "degraded" | "maintenance" | "offline";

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

export async function updateGameServer(
  id: number,
  updates: Partial<GameServer>
): Promise<GameServer | null> {
  mockServers = mockServers.map((server) =>
    server.id === id ? { ...server, ...updates } : server
  );

  return mockServers.find((server) => server.id === id) ?? null;
}