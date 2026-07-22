export default function VersionHistoryPage() {
  return (
    <div className="conduct-page">
      <header className="conduct-page-header">
        <div>
          <p className="conduct-page-eyebrow">Policy audit trail</p>
          <h1>Version History</h1>
          <p>
            Review published versions, policy authors, change summaries,
            approval history, and previous conduct configurations.
          </p>
        </div>

        <button type="button" className="conduct-secondary-button">
          Compare versions
        </button>
      </header>

      <section className="conduct-metrics">
        <article className="conduct-metric-card">
          <span>Current version</span>
          <strong>3.8</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Published versions</span>
          <strong>14</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Changes this month</span>
          <strong>9</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Contributors</span>
          <strong>6</strong>
        </article>
      </section>

      <section className="conduct-panel">
        <div className="conduct-panel-header">
          <div>
            <h2>Policy change log</h2>
            <p>Complete audit history for published conduct changes.</p>
          </div>

          <span className="conduct-status-badge">Version 3.8 active</span>
        </div>

        <div className="conduct-placeholder-content">
          <h3>Version timeline</h3>
          <p>
            This section will list each version, publication date, author,
            approval status, change summary, and mock rollback action.
          </p>
        </div>
      </section>
    </div>
  );
}