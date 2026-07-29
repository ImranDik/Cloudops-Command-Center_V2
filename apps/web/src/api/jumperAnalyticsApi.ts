import {
  apiGet,
  apiPost,
} from "./client";

export type JumperPlayerStats = {
  user_id: number;
  username: string;
  total_runs: number;
  highest_level: number;
  best_completion_time: number | null;
  highest_score: number;
  coin_balance: number;
  courses_completed: number;
  last_completed_level_name: string | null;
  completion_rate: number;
  average_completion_time: number | null;
  best_achieved_at: string | null;
  leaderboard_resets: number;
  leaderboard_reset_at: string | null;
};

export type JumperLeaderboardPlayer = {
  id: string;
  rank: number;
  username: string;
  highest_level: number;
  best_completion_time: number | null;
  highest_score: number;
  coin_balance: number;
  courses_completed: number;
  last_completed_level_name: string | null;
  leaderboard_resets: number;
  is_current_user: boolean;
};

export type JumperLeaderboardReset = {
  triggered: boolean;
  previous_coin_balance: number | null;
  reset_count: number;
};

export type JumperRun = {
  id: number;
  score: number;
  coins: number;
  level: number;
  level_name: string;
  completion_time: number;
  completed: boolean;
  client_result_id: string | null;
  occurred_at: string;
};

export type JumperAnalyticsResponse = {
  player: JumperPlayerStats;
  current_player: JumperLeaderboardPlayer;
  leaderboard: JumperLeaderboardPlayer[];
  recent_runs: JumperRun[];
  leaderboard_reset: JumperLeaderboardReset | null;
};

type JumperApiLeaderboardPlayer = JumperPlayerStats & {
  rank: number;
};

type JumperApiAnalyticsResponse = {
  player: JumperPlayerStats;
  player_rank: number | null;
  leaderboard: JumperApiLeaderboardPlayer[];
  recent_runs?: JumperRun[];
  leaderboard_reset?: JumperLeaderboardReset;
};

export type SubmitJumperResultInput = {
  client_result_id: string;
  level_played: number;
  level_name: string;
  completion_time: number;
  final_score: number;
  coins_earned: number;
  game_coin_balance?: number;
  completed?: boolean;
};

function normalizeAnalytics(
  response: JumperApiAnalyticsResponse,
): JumperAnalyticsResponse {
  const currentRank = response.player_rank ?? 0;
  const leaderboard = response.leaderboard.map((player) => ({
    id: String(player.user_id),
    rank: player.rank,
    username: player.username,
    highest_level: player.highest_level,
    best_completion_time: player.best_completion_time,
    highest_score: player.highest_score,
    coin_balance: player.coin_balance,
    courses_completed: player.courses_completed,
    last_completed_level_name: player.last_completed_level_name,
    leaderboard_resets: player.leaderboard_resets,
    is_current_user: player.user_id === response.player.user_id,
  }));

  return {
    player: response.player,
    current_player: {
      id: String(response.player.user_id),
      rank: currentRank,
      username: response.player.username,
      highest_level: response.player.highest_level,
      best_completion_time: response.player.best_completion_time,
      highest_score: response.player.highest_score,
      coin_balance: response.player.coin_balance,
      courses_completed: response.player.courses_completed,
      last_completed_level_name:
        response.player.last_completed_level_name,
      leaderboard_resets: response.player.leaderboard_resets,
      is_current_user: true,
    },
    leaderboard,
    recent_runs: response.recent_runs ?? [],
    leaderboard_reset: response.leaderboard_reset ?? null,
  };
}

export async function getJumperAnalytics() {
  const response = await apiGet<JumperApiAnalyticsResponse>(
    "/jumper/analytics",
  );
  return normalizeAnalytics(response);
}

export async function submitJumperResult(
  result: SubmitJumperResultInput,
) {
  const response = await apiPost<JumperApiAnalyticsResponse>(
    "/jumper/results",
    result,
  );
  return normalizeAnalytics(response);
}
