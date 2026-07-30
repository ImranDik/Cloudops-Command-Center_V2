import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  getJumperAnalytics,
  type JumperAnalyticsResponse,
} from "../../api/jumperAnalyticsApi";

import "./JumperAnalyticsPage.css";

function formatCompletionTime(
  totalSeconds: number | null,
) {
  if (
    totalSeconds === null
    || totalSeconds >= 999999
  ) {
    return "--:--.---";
  }

  const minutes = Math.floor(
    totalSeconds / 60,
  );

  const seconds = Math.floor(
    totalSeconds % 60,
  );

  const milliseconds = Math.floor(
    (totalSeconds % 1) * 1000,
  );

  return `${String(minutes).padStart(
    2,
    "0",
  )}:${String(seconds).padStart(
    2,
    "0",
  )}.${String(milliseconds).padStart(
    3,
    "0",
  )}`;
}

function JumperAnalyticsPage() {
  const [analytics, setAnalytics] =
    useState<JumperAnalyticsResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    try {
      setRefreshing(true);
      setError("");

      const response = await getJumperAnalytics();

      setAnalytics(response);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Failed to load Jumper 3D analytics.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <div className="jumper-analytics-page">
        <p>Loading Jumper 3D analytics...</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="jumper-analytics-page">
        <h1>Analytics</h1>

        <p role="alert">
          {error || "Analytics data is unavailable."}
        </p>
      </div>
    );
  }

  const playerStats = analytics.player;
  const currentPlayer = analytics.current_player;
  const leaderboard = analytics.leaderboard;
  const latestRun = analytics.recent_runs[0] ?? null;

  return (
    <div className="jumper-analytics-page">
      <section className="jumper-analytics-header">
        <div>
          <span className="jumper-analytics-eyebrow">
            Jumper 3D player analytics
          </span>

          <h1>Analytics</h1>

          <p>
            Real completed runs from Jumper 3D update the course name,
            completion time, score, coins, and coin-ranked leaderboard.
          </p>
        </div>

        <button
          type="button"
          className="jumper-analytics-primary-button"
          onClick={() => void loadAnalytics()}
          disabled={refreshing}
        >
          {refreshing ? "Refreshing..." : "Refresh Analytics"}
        </button>
      </section>

      {error && (
        <div
          className="jumper-analytics-error"
          role="alert"
        >
          {error}
        </div>
      )}

      <section className="jumper-analytics-profile-banner">
        <div>
          <span>Logged-in player</span>
          <strong>{currentPlayer.username}</strong>
          <small>CloudOps authenticated account</small>
        </div>

        <div className="jumper-analytics-rank-badge">
          <span>Current rank</span>
          <strong>#{currentPlayer.rank}</strong>
        </div>
      </section>

      <section className="jumper-analytics-metric-grid">
        <MetricCard
          label="Latest Final Score"
          value={(latestRun?.score ?? 0).toLocaleString()}
          detail="Most recently completed run"
        />

        <MetricCard
          label="Latest Completion Time"
          value={formatCompletionTime(
            latestRun?.completion_time ?? null,
          )}
          detail="Time from the embedded game"
        />

        <MetricCard
          label="Last Level Completed"
          value={
            latestRun?.level_name
            ?? playerStats.last_completed_level_name
            ?? "No completed course"
          }
          detail="Most recent Jumper 3D course"
        />

        <MetricCard
          label="Coin Balance"
          value={playerStats.coin_balance.toLocaleString()}
          detail="Available coins"
        />

        <MetricCard
          label="Courses Completed"
          value={playerStats.courses_completed.toLocaleString()}
          detail="Completed parkour runs"
        />

        <MetricCard
          label="Number-One Resets"
          value={playerStats.leaderboard_resets.toLocaleString()}
          detail="Times you reached the top of the coin ladder"
        />
      </section>

      <section className="jumper-analytics-panel">
        <div className="jumper-analytics-panel-header">
          <div>
            <span className="jumper-analytics-eyebrow">
              Global rankings
            </span>

            <h2>Top 100 Coin Balances</h2>
          </div>

          <span className="jumper-analytics-player-count">
            {leaderboard.length} ranked players
          </span>
        </div>

        <div className="jumper-analytics-table-wrapper">
          <table className="jumper-analytics-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Player</th>
                <th>Last Level Completed</th>
                <th>Completion Time</th>
                <th>Final Score</th>
                <th>Coin Balance</th>
              </tr>
            </thead>

            <tbody>
              {leaderboard.map((player) => (
                <tr
                  key={player.id}
                  className={
                    player.is_current_user
                      ? "jumper-analytics-current-row"
                      : ""
                  }
                >
                  <td>
                    <span
                      className={`jumper-analytics-rank rank-${player.rank}`}
                    >
                      #{player.rank}
                    </span>
                  </td>

                  <td>
                    <div className="jumper-analytics-player-name">
                      <span className="jumper-analytics-avatar">
                        {player.username.charAt(0).toUpperCase()}
                      </span>

                      <div>
                        <strong>{player.username}</strong>

                        {player.is_current_user && (
                          <span>You</span>
                        )}
                      </div>
                    </div>
                  </td>

                  <td>
                    {player.last_completed_level_name
                      ?? "No completed course"}
                  </td>

                  <td>
                    {formatCompletionTime(
                      player.best_completion_time,
                    )}
                  </td>

                  <td>
                    {player.highest_score.toLocaleString()}
                  </td>

                  <td>
                    {player.coin_balance.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="jumper-analytics-your-position">
        <div>
          <span className="jumper-analytics-eyebrow">
            Your leaderboard position
          </span>

          <h2>{currentPlayer.username}</h2>

          <p>
            Rankings use coin balance. Reaching #1 resets your balance
            to zero and places you at the bottom to begin another climb.
          </p>
        </div>

        <div className="jumper-analytics-position-stats">
          <PositionStat
            label="Rank"
            value={`#${currentPlayer.rank}`}
          />

          <PositionStat
            label="Last course"
            value={
              latestRun?.level_name
              ?? currentPlayer.last_completed_level_name
              ?? "None yet"
            }
          />

          <PositionStat
            label="Time"
            value={formatCompletionTime(
              latestRun?.completion_time ?? null,
            )}
          />

          <PositionStat
            label="Score"
            value={(latestRun?.score ?? 0).toLocaleString()}
          />

          <PositionStat
            label="Coins"
            value={currentPlayer.coin_balance.toLocaleString()}
          />

          <PositionStat
            label="#1 resets"
            value={currentPlayer.leaderboard_resets.toLocaleString()}
          />
        </div>
      </section>
    </div>
  );
}

type MetricCardProps = {
  label: string;
  value: string;
  detail: string;
};

function MetricCard({
  label,
  value,
  detail,
}: MetricCardProps) {
  return (
    <article className="jumper-analytics-metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

type PositionStatProps = {
  label: string;
  value: string;
};

function PositionStat({
  label,
  value,
}: PositionStatProps) {
  return (
    <div className="jumper-analytics-position-stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default JumperAnalyticsPage;
