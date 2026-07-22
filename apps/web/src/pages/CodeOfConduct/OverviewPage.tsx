const recentUpdates = [
  {
    title: "Cheating and unauthorized software",
    detail: "Evidence requirements were clarified.",
    date: "14 July 2026",
  },
  {
    title: "Harassment enforcement policy",
    detail: "Repeat-offence suspension increased to 14 days.",
    date: "11 July 2026",
  },
  {
    title: "Appeals review process",
    detail: "Added secondary-review requirements for permanent bans.",
    date: "8 July 2026",
  },
];

export default function OverviewPage() {
  return (
    <div className="conduct-page">
      <header className="conduct-page-header">
        <div>
          <p className="conduct-page-eyebrow">Governance dashboard</p>
          <h1>Code of Conduct Overview</h1>
          <p>
            Review the health of player rules, moderation policies,
            enforcement standards, and appeal outcomes.
          </p>
        </div>

        <button type="button" className="conduct-primary-button">
          Create policy draft
        </button>
      </header>

      <section className="conduct-metrics">
        <article className="conduct-metric-card">
          <span>Published rules</span>
          <strong>18</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Moderator policies</span>
          <strong>11</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Pending appeals</span>
          <strong>7</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Pending changes</span>
          <strong>3</strong>
        </article>
      </section>

      <section className="conduct-panel">
        <div className="conduct-panel-header">
          <div>
            <h2>Recent policy updates</h2>
            <p>Latest changes made across the conduct framework.</p>
          </div>

          <span className="conduct-status-badge">Version 3.8 active</span>
        </div>

        <div className="conduct-placeholder-content">
          <div className="conduct-update-list">
            {recentUpdates.map((update) => (
              <article
                key={`${update.title}-${update.date}`}
                className="conduct-update-item"
              >
                <div>
                  <h3>{update.title}</h3>
                  <p>{update.detail}</p>
                </div>

                <span>{update.date}</span>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}