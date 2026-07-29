import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  getJumperAnalytics,
  submitJumperResult,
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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    try {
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
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const simulateCompletedCourse = async () => {
    if (!analytics) {
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const previousStats = analytics.player;

      const response = await submitJumperResult({
        level_played:
          previousStats.highest_level + 1,

        completion_time:
          previousStats.best_completion_time === null
            ? 180
            : Math.max(
                30,
                Number(
                  (
                    previousStats.best_completion_time -
                    5.25
                  ).toFixed(3),
                ),
              ),

        final_score:
          previousStats.highest_score + 4250,

        coins_earned: 125,
      });

      setAnalytics(response);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Failed to submit Jumper 3D result.",
      );
    } finally {
      setSubmitting(false);
    }
  };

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

  return (
    <div className="jumper-analytics-page">
      <section className="jumper-analytics-header">
        <div>
          <span className="jumper-analytics-eyebrow">
            Jumper 3D player analytics
          </span>

          <h1>Analytics</h1>

          <p>
            Track course completion times, level progress, scores,
            coin balances, and leaderboard position.
          </p>
        </div>

        <button
          type="button"
          className="jumper-analytics-primary-button"
          onClick={simulateCompletedCourse}
          disabled={submitting}
        >
          {submitting
            ? "Saving Course..."
            : "Simulate Completed Course"}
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
          label="Final Score"
          value={playerStats.highest_score.toLocaleString()}
          detail="Current personal score"
        />

        <MetricCard
          label="Best Completion Time"
          value={formatCompletionTime(
            playerStats.best_completion_time,
          )}
          detail="Fastest recorded course"
        />

        <MetricCard
          label="Level Played"
          value={`Level ${playerStats.highest_level}`}
          detail="Highest completed course"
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
      </section>

      <section className="jumper-analytics-panel">
        <div className="jumper-analytics-panel-header">
          <div>
            <span className="jumper-analytics-eyebrow">
              Global rankings
            </span>

            <h2>Top 100 Players</h2>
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
                <th>Level Played</th>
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

                  <td>Level {player.highest_level}</td>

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
            This panel stays visible even when your row is outside the
            visible part of the leaderboard.
          </p>
        </div>

        <div className="jumper-analytics-position-stats">
          <PositionStat
            label="Rank"
            value={`#${currentPlayer.rank}`}
          />

          <PositionStat
            label="Level"
            value={`${currentPlayer.highest_level}`}
          />

          <PositionStat
            label="Time"
            value={formatCompletionTime(
              currentPlayer.best_completion_time,
            )}
          />

          <PositionStat
            label="Score"
            value={currentPlayer.highest_score.toLocaleString()}
          />

          <PositionStat
            label="Coins"
            value={currentPlayer.coin_balance.toLocaleString()}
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
