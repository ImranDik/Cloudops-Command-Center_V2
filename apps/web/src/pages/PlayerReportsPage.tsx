import { useMemo, useState } from "react";
import "./PlayerReportsPage.css";
import { isAdministrator, normalizeRole } from "../utils/roles";

type ReportStatus =
  | "open"
  | "investigating"
  | "escalated"
  | "resolved"
  | "closed";

type ReportSeverity = "low" | "medium" | "high" | "critical";

interface ReportTimelineEvent {
  id: number;
  title: string;
  time: string;
}

interface PlayerReport {
  id: string;
  player: string;
  reportedBy: string;
  game: string;
  platform: string;
  category: string;
  severity: ReportSeverity;
  status: ReportStatus;
  assignedTo: string;
  createdAt: string;
  description: string;
  gameVersion: string;
  internalNotes: string;
  accountAgeDays: number;
  previousReports: number;
  warnings: number;
  temporaryBans: number;
  permanentBans: number;
  trustScore: number;
  attachments: string[];
  timeline: ReportTimelineEvent[];
}

const initialReports: PlayerReport[] = [
  {
    id: "PR-1001",
    player: "ShadowWolf",
    reportedBy: "NightFox",
    game: "Capstone Arena",
    platform: "Steam",
    category: "Cheating",
    severity: "critical",
    status: "open",
    assignedTo: "Unassigned",
    createdAt: "10 minutes ago",
    description:
      "The player appeared to track opponents through walls and reacted before they became visible.",
    gameVersion: "1.4.2",
    internalNotes: "",
    accountAgeDays: 421,
    previousReports: 12,
    warnings: 3,
    temporaryBans: 1,
    permanentBans: 0,
    trustScore: 42,
    attachments: ["wallhack-screenshot.png", "match-replay.mp4"],
    timeline: [
      {
        id: 1,
        title: "Report submitted",
        time: "10 minutes ago",
      },
      {
        id: 2,
        title: "Automated evidence scan completed",
        time: "8 minutes ago",
      },
    ],
  },
  {
    id: "PR-1002",
    player: "AcePilot",
    reportedBy: "Raven",
    game: "Capstone Arena",
    platform: "PlayStation",
    category: "Toxicity",
    severity: "medium",
    status: "investigating",
    assignedTo: "Alice",
    createdAt: "25 minutes ago",
    description:
      "Repeated abusive messages were sent through team chat during a ranked match.",
    gameVersion: "1.4.2",
    internalNotes: "Reviewing chat history and previous warnings.",
    accountAgeDays: 732,
    previousReports: 5,
    warnings: 2,
    temporaryBans: 0,
    permanentBans: 0,
    trustScore: 68,
    attachments: ["chat-log.txt"],
    timeline: [
      {
        id: 1,
        title: "Report submitted",
        time: "25 minutes ago",
      },
      {
        id: 2,
        title: "Assigned to Alice",
        time: "18 minutes ago",
      },
      {
        id: 3,
        title: "Investigation started",
        time: "12 minutes ago",
      },
    ],
  },
  {
    id: "PR-1003",
    player: "IronKnight",
    reportedBy: "FrostByte",
    game: "Capstone Arena",
    platform: "Xbox",
    category: "Exploit",
    severity: "high",
    status: "escalated",
    assignedTo: "Bob",
    createdAt: "1 hour ago",
    description:
      "The player repeatedly entered an unreachable area and attacked players from outside the map.",
    gameVersion: "1.4.1",
    internalNotes: "Possible map collision exploit. Engineering review requested.",
    accountAgeDays: 185,
    previousReports: 8,
    warnings: 1,
    temporaryBans: 1,
    permanentBans: 0,
    trustScore: 54,
    attachments: ["exploit-location.png", "server-log.json"],
    timeline: [
      {
        id: 1,
        title: "Report submitted",
        time: "1 hour ago",
      },
      {
        id: 2,
        title: "Assigned to Bob",
        time: "52 minutes ago",
      },
      {
        id: 3,
        title: "Escalated to engineering",
        time: "30 minutes ago",
      },
    ],
  },
  {
    id: "PR-1004",
    player: "NovaStrike",
    reportedBy: "BluePhoenix",
    game: "Capstone Arena",
    platform: "Steam",
    category: "Harassment",
    severity: "high",
    status: "resolved",
    assignedTo: "Charlie",
    createdAt: "3 hours ago",
    description:
      "The player targeted another user with repeated personal attacks across multiple matches.",
    gameVersion: "1.4.2",
    internalNotes: "Seven-day communication restriction issued.",
    accountAgeDays: 964,
    previousReports: 16,
    warnings: 4,
    temporaryBans: 2,
    permanentBans: 0,
    trustScore: 31,
    attachments: ["chat-history.txt"],
    timeline: [
      {
        id: 1,
        title: "Report submitted",
        time: "3 hours ago",
      },
      {
        id: 2,
        title: "Assigned to Charlie",
        time: "2 hours ago",
      },
      {
        id: 3,
        title: "Seven-day restriction issued",
        time: "45 minutes ago",
      },
      {
        id: 4,
        title: "Report resolved",
        time: "40 minutes ago",
      },
    ],
  },
  {
    id: "PR-1005",
    player: "PixelHunter",
    reportedBy: "StormRider",
    game: "Capstone Arena",
    platform: "Steam",
    category: "Griefing",
    severity: "low",
    status: "closed",
    assignedTo: "Alice",
    createdAt: "Yesterday",
    description:
      "The player blocked team movement and intentionally damaged friendly equipment.",
    gameVersion: "1.4.2",
    internalNotes: "Insufficient evidence. Report closed.",
    accountAgeDays: 1094,
    previousReports: 2,
    warnings: 0,
    temporaryBans: 0,
    permanentBans: 0,
    trustScore: 88,
    attachments: [],
    timeline: [
      {
        id: 1,
        title: "Report submitted",
        time: "Yesterday",
      },
      {
        id: 2,
        title: "Evidence reviewed",
        time: "Yesterday",
      },
      {
        id: 3,
        title: "Report closed",
        time: "Yesterday",
      },
    ],
  },
];

const moderators = ["Unassigned", "Alice", "Bob", "Charlie", "Diana"];

function formatLabel(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function PlayerReportsPage() {
  const storedUser = localStorage.getItem("current_user");
  const currentUser = storedUser
    ? (JSON.parse(storedUser) as { username?: string; role?: string })
    : null;
  const currentRole = normalizeRole(currentUser?.role);
  const canModerate = isAdministrator(currentRole);
  const [reports, setReports] = useState<PlayerReport[]>(initialReports);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [showCreateReport, setShowCreateReport] = useState(false);
  const [reportDraft, setReportDraft] = useState({
    player: "",
    platform: "Web",
    category: "Cheating",
    severity: "medium" as ReportSeverity,
    description: "",
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const selectedReport =
    reports.find((report) => report.id === selectedReportId) ?? null;

  const filteredReports = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return reports.filter((report) => {
      const matchesSearch =
        !normalizedSearch ||
        report.id.toLowerCase().includes(normalizedSearch) ||
        report.player.toLowerCase().includes(normalizedSearch) ||
        report.reportedBy.toLowerCase().includes(normalizedSearch) ||
        report.category.toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "all" || report.status === statusFilter;

      const matchesSeverity =
        severityFilter === "all" || report.severity === severityFilter;

      const matchesPlatform =
        platformFilter === "all" || report.platform === platformFilter;

      const matchesCategory =
        categoryFilter === "all" || report.category === categoryFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesSeverity &&
        matchesPlatform &&
        matchesCategory
      );
    });
  }, [
    reports,
    search,
    statusFilter,
    severityFilter,
    platformFilter,
    categoryFilter,
  ]);

  const metrics = useMemo(() => {
    return {
      total: reports.length,
      open: reports.filter((report) => report.status === "open").length,
      investigating: reports.filter(
        (report) => report.status === "investigating",
      ).length,
      critical: reports.filter((report) => report.severity === "critical")
        .length,
      resolved: reports.filter((report) => report.status === "resolved").length,
    };
  }, [reports]);

  function updateSelectedReport(patch: Partial<PlayerReport>) {
    if (!selectedReportId) return;

    setReports((currentReports) =>
      currentReports.map((report) =>
        report.id === selectedReportId
          ? {
              ...report,
              ...patch,
            }
          : report,
      ),
    );
  }

  function changeStatus(status: ReportStatus) {
    if (!selectedReport || !canModerate) return;

    const timelineEntry: ReportTimelineEvent = {
      id: Date.now(),
      title: `Status changed to ${formatLabel(status)}`,
      time: "Just now",
    };

    updateSelectedReport({
      status,
      timeline: [...selectedReport.timeline, timelineEntry],
    });
  }

  function assignModerator(assignedTo: string) {
    if (!selectedReport || !canModerate) return;

    const timelineEntry: ReportTimelineEvent = {
      id: Date.now(),
      title:
        assignedTo === "Unassigned"
          ? "Moderator assignment removed"
          : `Assigned to ${assignedTo}`,
      time: "Just now",
    };

    updateSelectedReport({
      assignedTo,
      timeline: [...selectedReport.timeline, timelineEntry],
    });
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setSeverityFilter("all");
    setPlatformFilter("all");
    setCategoryFilter("all");
  }

  function createReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextNumber =
      Math.max(
        ...reports.map((report) => Number(report.id.replace(/\D/g, "")) || 0),
        1000,
      ) + 1;
    const report: PlayerReport = {
      id: `PR-${nextNumber}`,
      player: reportDraft.player.trim(),
      reportedBy: currentUser?.username || "Demo user",
      game: "Jumper 3D",
      platform: reportDraft.platform,
      category: reportDraft.category,
      severity: reportDraft.severity,
      status: "open",
      assignedTo: "Unassigned",
      createdAt: "Just now",
      description: reportDraft.description.trim(),
      gameVersion: "Live demo",
      internalNotes: "",
      accountAgeDays: 0,
      previousReports: 0,
      warnings: 0,
      temporaryBans: 0,
      permanentBans: 0,
      trustScore: 100,
      attachments: [],
      timeline: [
        {
          id: Date.now(),
          title: "Report submitted",
          time: "Just now",
        },
      ],
    };
    setReports((current) => [report, ...current]);
    setSelectedReportId(report.id);
    setShowCreateReport(false);
    setReportDraft({
      player: "",
      platform: "Web",
      category: "Cheating",
      severity: "medium",
      description: "",
    });
  }

  return (
    <div className="player-reports-page">
      <header className="player-reports-header">
        <div>
          <p className="player-reports-eyebrow">GameOps moderation</p>
          <h1>Player Reports</h1>
          <p>
            Review player behaviour, cheating, exploits and gameplay reports.
          </p>
        </div>

        <button
          className="primary-button"
          type="button"
          onClick={() => setShowCreateReport(true)}
        >
          Create report
        </button>
      </header>

      {showCreateReport && (
        <form className="report-create-panel" onSubmit={createReport}>
          <div className="report-create-heading">
            <div>
              <strong>Create player report</strong>
              <span>Submitted as {currentUser?.username || "Demo user"}</span>
            </div>
            <button type="button" onClick={() => setShowCreateReport(false)}>
              Cancel
            </button>
          </div>
          <label>
            Player name
            <input
              required
              value={reportDraft.player}
              onChange={(event) =>
                setReportDraft({ ...reportDraft, player: event.target.value })
              }
            />
          </label>
          <label>
            Platform
            <select
              value={reportDraft.platform}
              onChange={(event) =>
                setReportDraft({ ...reportDraft, platform: event.target.value })
              }
            >
              <option>Web</option>
              <option>Steam</option>
              <option>PlayStation</option>
              <option>Xbox</option>
            </select>
          </label>
          <label>
            Category
            <select
              value={reportDraft.category}
              onChange={(event) =>
                setReportDraft({ ...reportDraft, category: event.target.value })
              }
            >
              <option>Cheating</option>
              <option>Toxicity</option>
              <option>Exploit</option>
              <option>Harassment</option>
              <option>Griefing</option>
              <option>Other</option>
            </select>
          </label>
          <label>
            Severity
            <select
              value={reportDraft.severity}
              onChange={(event) =>
                setReportDraft({
                  ...reportDraft,
                  severity: event.target.value as ReportSeverity,
                })
              }
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </label>
          <label className="report-create-description">
            Description
            <textarea
              required
              rows={4}
              value={reportDraft.description}
              onChange={(event) =>
                setReportDraft({
                  ...reportDraft,
                  description: event.target.value,
                })
              }
            />
          </label>
          <button className="primary-button" type="submit">
            Submit report
          </button>
        </form>
      )}

      <section className="report-metrics">
        <MetricCard label="Total reports" value={metrics.total} />
        <MetricCard label="Open" value={metrics.open} tone="warning" />
        <MetricCard
          label="Investigating"
          value={metrics.investigating}
          tone="info"
        />
        <MetricCard label="Critical" value={metrics.critical} tone="danger" />
        <MetricCard label="Resolved" value={metrics.resolved} tone="success" />
      </section>

      <section className="reports-panel">
        <div className="reports-toolbar">
          <div className="reports-search">
            <label htmlFor="report-search">Search reports</label>
            <input
              id="report-search"
              type="search"
              placeholder="Search ID, player, reporter or category"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <FilterSelect
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              ["all", "All statuses"],
              ["open", "Open"],
              ["investigating", "Investigating"],
              ["escalated", "Escalated"],
              ["resolved", "Resolved"],
              ["closed", "Closed"],
            ]}
          />

          <FilterSelect
            label="Severity"
            value={severityFilter}
            onChange={setSeverityFilter}
            options={[
              ["all", "All severities"],
              ["low", "Low"],
              ["medium", "Medium"],
              ["high", "High"],
              ["critical", "Critical"],
            ]}
          />

          <FilterSelect
            label="Platform"
            value={platformFilter}
            onChange={setPlatformFilter}
            options={[
              ["all", "All platforms"],
              ["Steam", "Steam"],
              ["PlayStation", "PlayStation"],
              ["Xbox", "Xbox"],
            ]}
          />

          <FilterSelect
            label="Category"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              ["all", "All categories"],
              ["Cheating", "Cheating"],
              ["Toxicity", "Toxicity"],
              ["Exploit", "Exploit"],
              ["Harassment", "Harassment"],
              ["Griefing", "Griefing"],
            ]}
          />

          <button
            className="secondary-button clear-filters-button"
            type="button"
            onClick={clearFilters}
          >
            Clear filters
          </button>
        </div>

        <div className="reports-table-header">
          <div>
            <h2>Report queue</h2>
            <p>{filteredReports.length} matching reports</p>
          </div>

          <button
            className="secondary-button"
            type="button"
            onClick={() => window.alert("CSV export will be added next.")}
          >
            Export CSV
          </button>
        </div>

        <div className="reports-table-wrapper">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Report</th>
                <th>Player</th>
                <th>Category</th>
                <th>Platform</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Assigned to</th>
                <th>Created</th>
              </tr>
            </thead>

            <tbody>
              {filteredReports.map((report) => (
                <tr
                  key={report.id}
                  tabIndex={0}
                  className={
                    report.id === selectedReportId ? "selected-row" : ""
                  }
                  onClick={() => setSelectedReportId(report.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      setSelectedReportId(report.id);
                    }
                  }}
                >
                  <td>
                    <strong>{report.id}</strong>
                    <span className="table-secondary">{report.game}</span>
                  </td>

                  <td>
                    <strong>{report.player}</strong>
                    <span className="table-secondary">
                      By {report.reportedBy}
                    </span>
                  </td>

                  <td>{report.category}</td>
                  <td>{report.platform}</td>

                  <td>
                    <ReportBadge
                      value={report.severity}
                      type="severity"
                    />
                  </td>

                  <td>
                    <ReportBadge value={report.status} type="status" />
                  </td>

                  <td>{report.assignedTo}</td>
                  <td>{report.createdAt}</td>
                </tr>
              ))}

              {filteredReports.length === 0 && (
                <tr>
                  <td className="reports-empty-state" colSpan={8}>
                    <strong>No reports found</strong>
                    <span>Change or clear the active filters.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedReport && (
        <div
          className="report-drawer-backdrop"
          onMouseDown={(event) => {
            if (event.currentTarget === event.target) {
              setSelectedReportId(null);
            }
          }}
        >
          <aside
            className="report-drawer"
            aria-label={`Report ${selectedReport.id}`}
          >
            <header className="report-drawer-header">
              <div>
                <span className="report-drawer-id">{selectedReport.id}</span>
                <h2>{selectedReport.player}</h2>
                <p>
                  Reported by {selectedReport.reportedBy} ·{" "}
                  {selectedReport.createdAt}
                </p>
              </div>

              <button
                className="drawer-close-button"
                type="button"
                aria-label="Close report details"
                onClick={() => setSelectedReportId(null)}
              >
                ×
              </button>
            </header>

            <div className="drawer-badges">
              <ReportBadge
                value={selectedReport.severity}
                type="severity"
              />
              <ReportBadge value={selectedReport.status} type="status" />
              <span className="neutral-badge">
                {selectedReport.category}
              </span>
            </div>

            <section className="drawer-section">
              <h3>Report details</h3>

              <div className="report-details-grid">
                <ReportDetail
                  label="Game"
                  value={selectedReport.game}
                />
                <ReportDetail
                  label="Platform"
                  value={selectedReport.platform}
                />
                <ReportDetail
                  label="Game version"
                  value={selectedReport.gameVersion}
                />
                <ReportDetail
                  label="Assigned to"
                  value={selectedReport.assignedTo}
                />
              </div>

              <div className="report-description">
                <span>Description</span>
                <p>{selectedReport.description}</p>
              </div>
            </section>

            {canModerate ? (
              <section className="drawer-section">
              <h3>Moderation controls</h3>

              <div className="drawer-controls-grid">
                <label>
                  <span>Status</span>
                  <select
                    value={selectedReport.status}
                    onChange={(event) =>
                      changeStatus(event.target.value as ReportStatus)
                    }
                  >
                    <option value="open">Open</option>
                    <option value="investigating">Investigating</option>
                    <option value="escalated">Escalated</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </label>

                <label>
                  <span>Assigned moderator</span>
                  <select
                    value={selectedReport.assignedTo}
                    onChange={(event) =>
                      assignModerator(event.target.value)
                    }
                  >
                    {moderators.map((moderator) => (
                      <option key={moderator} value={moderator}>
                        {moderator}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="internal-notes-field">
                <span>Internal notes</span>
                <textarea
                  rows={5}
                  value={selectedReport.internalNotes}
                  placeholder="Add notes visible only to moderators..."
                  onChange={(event) =>
                    updateSelectedReport({
                      internalNotes: event.target.value,
                    })
                  }
                />
              </label>

              <div className="moderation-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => changeStatus("investigating")}
                >
                  Start investigation
                </button>

                <button
                  type="button"
                  className="warning-button"
                  onClick={() =>
                    window.alert(
                      `Warning issued to ${selectedReport.player}.`,
                    )
                  }
                >
                  Issue warning
                </button>

                <button
                  type="button"
                  className="danger-button"
                  onClick={() =>
                    window.alert(
                      `Suspension workflow opened for ${selectedReport.player}.`,
                    )
                  }
                >
                  Suspend player
                </button>

                <button
                  type="button"
                  className="success-button"
                  onClick={() => changeStatus("resolved")}
                >
                  Resolve report
                </button>
              </div>
              </section>
            ) : (
              <section className="drawer-section">
                <h3>Read-only report</h3>
                <p>
                  Your {currentRole} role can create reports but cannot change
                  moderation status, assignments, notes, warnings, or account
                  actions.
                </p>
              </section>
            )}

            <section className="drawer-section">
              <h3>Player history</h3>

              <div className="player-history-grid">
                <HistoryMetric
                  label="Account age"
                  value={`${selectedReport.accountAgeDays} days`}
                />
                <HistoryMetric
                  label="Previous reports"
                  value={selectedReport.previousReports}
                />
                <HistoryMetric
                  label="Warnings"
                  value={selectedReport.warnings}
                />
                <HistoryMetric
                  label="Temporary bans"
                  value={selectedReport.temporaryBans}
                />
                <HistoryMetric
                  label="Permanent bans"
                  value={selectedReport.permanentBans}
                />
                <HistoryMetric
                  label="Trust score"
                  value={`${selectedReport.trustScore}/100`}
                />
              </div>
            </section>

            <section className="drawer-section">
              <h3>Evidence</h3>

              {selectedReport.attachments.length > 0 ? (
                <div className="attachment-list">
                  {selectedReport.attachments.map((attachment) => (
                    <button
                      key={attachment}
                      type="button"
                      onClick={() =>
                        window.alert(`Opening ${attachment}`)
                      }
                    >
                      <span>📎</span>
                      <span>{attachment}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="empty-section-message">
                  No evidence files were attached.
                </p>
              )}
            </section>

            <section className="drawer-section">
              <h3>Moderation timeline</h3>

              <ol className="moderation-timeline">
                {[...selectedReport.timeline].reverse().map((event) => (
                  <li key={event.id}>
                    <span className="timeline-dot" />
                    <div>
                      <strong>{event.title}</strong>
                      <span>{event.time}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number | string;
  tone?: "default" | "warning" | "info" | "danger" | "success";
}) {
  return (
    <article className={`report-metric-card metric-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="reports-filter">
      <span>{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

function ReportBadge({
  value,
  type,
}: {
  value: ReportStatus | ReportSeverity;
  type: "status" | "severity";
}) {
  return (
    <span className={`report-badge ${type}-${value}`}>
      {formatLabel(value)}
    </span>
  );
}

function ReportDetail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="report-detail">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function HistoryMetric({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="history-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
