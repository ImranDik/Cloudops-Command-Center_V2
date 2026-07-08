export type GameOpsStats = {
  livePlayers: number;
  activeMatches: number;
  regions: string[];
  gameStatus: "online" | "degraded" | "offline" | "maintenance";
};

export async function getGameOpsStats(): Promise<GameOpsStats> {
  return Promise.resolve({
    livePlayers: 12482,
    activeMatches: 846,
    regions: ["OCE", "NA", "EU", "ASIA"],
    gameStatus: "online",
  });
}