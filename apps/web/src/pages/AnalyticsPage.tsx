import { useMemo, useState } from "react";
import "./AnalyticsPage.css";

type TimeRange = "24h" | "7d" | "30d";

type ServerRow = {
  region: string;
  players: number;
  cpu: number;
  memory: number;
  latency: number;
  status: "Healthy" | "Warning" | "Critical";
};

const activityByRange: Record<TimeRange, number[]> = {
  "24h": [
    1800, 1450, 1200, 1050, 980, 1100, 1600, 2500,
    3900, 5200, 6100, 6800, 7200, 7600, 8100, 8600,
    9300, 10100, 10800, 9900, 8700, 7100, 5200, 3400,
  ],
  "7d": [42200, 46100, 43800, 49100, 53600, 58400, 61200],
  "30d": [
    38200, 40100, 39700, 41200, 43600, 45100, 44700, 46500,
    48200, 47800, 50100, 51400, 50900, 52800, 54100, 55700,
    56300, 58100, 59400, 60700, 61200, 62100, 63800, 64600,
    65900, 67100, 68400, 69600, 71200, 72800,
  ],
};

const serverRows: ServerRow[] = [
  {
    region: "Sydney",
    players: 5421,
    cpu: 42,
    memory: 61,
    latency: 18,
    status: "Healthy",
  },
  {
    region: "Singapore",
    players: 4332,
    cpu: 57,
    memory: 70,
    latency: 43,
    status: "Healthy",
  },
  {
    region: "Tokyo",
    players: 3890,
    cpu: 63,
    memory: 75,
    latency: 51,
    status: "Healthy",
  },
  {
    region: "US West",
    players: 6108,
    cpu: 81,
    memory: 87,
    latency: 112,
    status: "Warning",
  },
  {
    region: "US East",
    players: 4784,
    cpu: 68,
    memory: 73,
    latency: 96,
    status: "Healthy",
  },
  {
    region: "Europe",
    players: 5197,
    cpu: 88,
    memory: 91,
    latency: 134,
    status: "Critical",
  },
];

const liveEvents = [
  {
    time: "16:42",
    title: "Sydney server capacity increased",
    type: "Server",
  },
  {
    time: "16:41",
    title: "Player appeal approved",
    type: "Moderation",
  },
  {
    time: "16:40",
    title: "Game update 2.8.4 deployed",
    type: "Deployment",
  },
  {
    time: "16:39",
    title: "Battle Pass purchase completed",
    type: "Economy",
  },
  {
    time: "16:38",
    title: "High-latency warning detected in Europe",
    type: "Warning",
  },
  {
    time: "16:37",
    title: "Ranked match 452981 completed",
    type: "Match",
  },
];

const regionDistribution = [
  { name: "North America", value: 31 },
  { name: "Asia Pacific", value: 29 },
  { name: "Europe", value: 24 },
  { name: "South America", value: 10 },
  { name: "Other", value: 6 },
];

function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState<TimeRange>("24h");

  const activity = activityByRange[timeRange];

  const chartPoints = useMemo(() => {
    const width = 900;
    const height = 250;
    const padding = 18;

    const max = Math.max(...activity);
    const min = Math.min(...activity);
    const spread = max - min || 1;

    return activity
      .map((value, index) => {
        const x =
          padding +
          (index / Math.max(activity.length - 1, 1)) *
            (width - padding * 2);

        const y =
          height -
          padding -
          ((value - min) / spread) * (height - padding * 2);

        return `${x},${y}`;
      })
      .join(" ");
  }, [activity]);

  const exportCsv = () => {
    const rows = [
      ["Metric", "Value"],
      ["Daily Active Players", "48231"],
      ["Monthly Active Players", "612480"],
      ["Peak Concurrent Players", "10834"],
      ["Revenue Today", "18420"],
      ["Average Session", "42 minutes"],
      ["Open Reports", "128"],
      ["Bans Today", "46"],
      ["Server Health", "94%"],
    ];

    const csv = rows.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "gameops-analytics.csv";
    anchor.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="analytics-page">
      <section className="analytics-header">
        <div>
          <span className="analytics-eyebrow">GameOps intelligence</span>
          <h1>Analytics</h1>
          <p>
            Monitor player engagement, match activity, server health,
            retention, moderation, and revenue.
          </p>
        </div>

        <div className="analytics-header-actions">
          <div className="analytics-range-control">
            {(["24h", "7d", "30d"] as TimeRange[]).map((range) => (
              <button
                key={range}
                type="button"
                className={timeRange === range ? "active" : ""}
                onClick={() => setTimeRange(range)}
              >
                {range === "24h"
                  ? "24 Hours"
                  : range === "7d"
                    ? "7 Days"
                    : "30 Days"}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="analytics-primary-button"
            onClick={exportCsv}
          >
            Export CSV
          </button>
        </div>
      </section>

      <section className="analytics-kpi-grid">
        <MetricCard
          label="Daily Active Players"
          value="48,231"
          change="+8.4%"
          positive
        />
        <MetricCard
          label="Monthly Active Players"
          value="612,480"
          change="+5.1%"
          positive
        />
        <MetricCard
          label="Peak Concurrent"
          value="10,834"
          change="+12.6%"
          positive
        />
        <MetricCard
          label="Revenue Today"
          value="$18,420"
          change="+6.8%"
          positive
        />
        <MetricCard
          label="Average Session"
          value="42 min"
          change="+2.3%"
          positive
        />
        <MetricCard
          label="Open Reports"
          value="128"
          change="-11.2%"
          positive
        />
        <MetricCard
          label="Bans Today"
          value="46"
          change="+4"
        />
        <MetricCard
          label="Server Health"
          value="94%"
          change="-2.0%"
        />
      </section>

      <section className="analytics-grid analytics-grid-main">
        <article className="analytics-panel analytics-activity-panel">
          <div className="analytics-panel-header">
            <div>
              <span className="analytics-panel-eyebrow">Engagement</span>
              <h2>Player Activity</h2>
            </div>

            <span className="analytics-live-indicator">
              <span />
              Live
            </span>
          </div>

          <div className="analytics-chart-summary">
            <div>
              <strong>
                {Math.max(...activity).toLocaleString()}
              </strong>
              <span>Peak players</span>
            </div>

            <div>
              <strong>
                {Math.round(
                  activity.reduce((sum, value) => sum + value, 0) /
                    activity.length,
                ).toLocaleString()}
              </strong>
              <span>Average players</span>
            </div>
          </div>

          <div className="analytics-line-chart">
            <svg
              viewBox="0 0 900 250"
              role="img"
              aria-label="Player activity chart"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient
                  id="activityArea"
                  x1="0"
                  x2="0"
                  y1="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="var(--app-accent)"
                    stopOpacity="0.42"
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--app-accent)"
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>

              <line x1="0" y1="50" x2="900" y2="50" />
              <line x1="0" y1="125" x2="900" y2="125" />
              <line x1="0" y1="200" x2="900" y2="200" />

              <polygon
                points={`18,232 ${chartPoints} 882,232`}
                fill="url(#activityArea)"
                stroke="none"
              />

              <polyline
                points={chartPoints}
                fill="none"
                stroke="var(--app-accent)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="analytics-chart-labels">
            <span>Start</span>
            <span>Midpoint</span>
            <span>Latest</span>
          </div>
        </article>

        <article className="analytics-panel">
          <div className="analytics-panel-header">
            <div>
              <span className="analytics-panel-eyebrow">Geography</span>
              <h2>Player Distribution</h2>
            </div>
          </div>

          <div className="analytics-region-list">
            {regionDistribution.map((region) => (
              <div key={region.name} className="analytics-region-row">
                <div>
                  <span>{region.name}</span>
                  <strong>{region.value}%</strong>
                </div>

                <div className="analytics-progress-track">
                  <span style={{ width: `${region.value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="analytics-grid analytics-grid-three">
        <article className="analytics-panel">
          <div className="analytics-panel-header">
            <div>
              <span className="analytics-panel-eyebrow">Matches</span>
              <h2>Match Analytics</h2>
            </div>
          </div>

          <div className="analytics-stat-list">
            <StatRow label="Total matches" value="84,291" />
            <StatRow label="Ranked matches" value="31,842" />
            <StatRow label="Casual matches" value="52,449" />
            <StatRow label="Average match" value="18m 42s" />
            <StatRow label="Average queue" value="1m 14s" />
            <StatRow label="Completion rate" value="96.8%" />
          </div>
        </article>

        <article className="analytics-panel">
          <div className="analytics-panel-header">
            <div>
              <span className="analytics-panel-eyebrow">Economy</span>
              <h2>Revenue</h2>
            </div>
          </div>

          <div className="analytics-stat-list">
            <StatRow label="Revenue today" value="$18,420" />
            <StatRow label="Revenue this month" value="$421,680" />
            <StatRow label="Battle Pass sales" value="8,319" />
            <StatRow label="Average purchase" value="$14.72" />
            <StatRow label="Top item" value="Solar Phantom" />
            <StatRow label="Currency spent" value="19.4M" />
          </div>
        </article>

        <article className="analytics-panel">
          <div className="analytics-panel-header">
            <div>
              <span className="analytics-panel-eyebrow">Retention</span>
              <h2>Player Retention</h2>
            </div>
          </div>

          <div className="analytics-retention-grid">
            <RetentionCard label="Day 1" value="71%" />
            <RetentionCard label="Day 7" value="49%" />
            <RetentionCard label="Day 30" value="31%" />
            <RetentionCard label="Churn" value="8.2%" negative />
          </div>
        </article>
      </section>

      <section className="analytics-panel">
        <div className="analytics-panel-header">
          <div>
            <span className="analytics-panel-eyebrow">Infrastructure</span>
            <h2>Server Analytics</h2>
          </div>
        </div>

        <div className="analytics-table-wrapper">
          <table className="analytics-table">
            <thead>
              <tr>
                <th>Region</th>
                <th>Players</th>
                <th>CPU</th>
                <th>Memory</th>
                <th>Latency</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {serverRows.map((server) => (
                <tr key={server.region}>
                  <td>
                    <strong>{server.region}</strong>
                  </td>
                  <td>{server.players.toLocaleString()}</td>
                  <td>{server.cpu}%</td>
                  <td>{server.memory}%</td>
                  <td>{server.latency} ms</td>
                  <td>
                    <span
                      className={`analytics-status analytics-status-${server.status.toLowerCase()}`}
                    >
                      {server.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="analytics-grid analytics-grid-bottom">
        <article className="analytics-panel">
          <div className="analytics-panel-header">
            <div>
              <span className="analytics-panel-eyebrow">Trust and safety</span>
              <h2>Player Behaviour</h2>
            </div>
          </div>

          <div className="analytics-behaviour-grid">
            <MiniMetric label="Reports submitted" value="1,284" />
            <MiniMetric label="Reports resolved" value="1,156" />
            <MiniMetric label="Appeals submitted" value="92" />
            <MiniMetric label="Appeals accepted" value="18" />
            <MiniMetric label="Chat violations" value="364" />
            <MiniMetric label="Reputation score" value="82.4" />
          </div>
        </article>

        <article className="analytics-panel">
          <div className="analytics-panel-header">
            <div>
              <span className="analytics-panel-eyebrow">Operations</span>
              <h2>Live Feed</h2>
            </div>

            <span className="analytics-live-indicator">
              <span />
              Updating
            </span>
          </div>

          <div className="analytics-live-feed">
            {liveEvents.map((event) => (
              <div
                key={`${event.time}-${event.title}`}
                className="analytics-live-event"
              >
                <time>{event.time}</time>

                <div>
                  <strong>{event.title}</strong>
                  <span>{event.type}</span>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="analytics-panel analytics-export-panel">
        <div>
          <span className="analytics-panel-eyebrow">Reporting</span>
          <h2>Export Reports</h2>
          <p>
            Download analytics snapshots for operational reviews and
            stakeholder reporting.
          </p>
        </div>

        <div className="analytics-export-actions">
          <button type="button" onClick={exportCsv}>
            Export CSV
          </button>
          <button type="button">Export PDF</button>
          <button type="button">Weekly Report</button>
          <button type="button">Monthly Report</button>
        </div>
      </section>
    </div>
  );
}

type MetricCardProps = {
  label: string;
  value: string;
  change: string;
  positive?: boolean;
};

function MetricCard({
  label,
  value,
  change,
  positive = false,
}: MetricCardProps) {
  return (
    <article className="analytics-metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small className={positive ? "positive" : ""}>{change}</small>
    </article>
  );
}

function StatRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="analytics-stat-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function RetentionCard({
  label,
  value,
  negative = false,
}: {
  label: string;
  value: string;
  negative?: boolean;
}) {
  return (
    <div className="analytics-retention-card">
      <span>{label}</span>
      <strong className={negative ? "negative" : ""}>{value}</strong>
    </div>
  );
}

function MiniMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="analytics-mini-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default AnalyticsPage;