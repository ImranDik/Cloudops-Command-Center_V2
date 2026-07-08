export type GameOpsStats = {
  livePlayers: number;
  activeMatches: number;
  regions: string[];
  gameStatus: "online" | "degraded" | "offline" | "maintenance";
  matchmakingQueue: number;
  playerReports: number;
  antiCheatAlerts: number;
};

export async function getGameOpsStats(): Promise<GameOpsStats> {
  return Promise.resolve({
    livePlayers: Math.floor(11000 + Math.random() * 2500),
    activeMatches: Math.floor(700 + Math.random() * 250),
    regions: ["OCE", "NA", "EU", "ASIA"],
    gameStatus: "online",
    matchmakingQueue: Math.floor(100 + Math.random() * 500),
    playerReports: Math.floor(20 + Math.random() * 80),
    antiCheatAlerts: Math.floor(3 + Math.random() * 15),
  });
}