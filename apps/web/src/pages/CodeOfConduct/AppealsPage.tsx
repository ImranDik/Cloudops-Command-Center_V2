export default function AppealsPage() {
  return (
    <div className="conduct-page">
      <header className="conduct-page-header">
        <div>
          <p className="conduct-page-eyebrow">Decision review</p>
          <h1>Appeals</h1>
          <p>
            Review player appeals, inspect the original moderation decision,
            and record whether the enforcement action is upheld or changed.
          </p>
        </div>

        <button type="button" className="conduct-secondary-button">
          Export appeals
        </button>
      </header>

      <section className="conduct-metrics">
        <article className="conduct-metric-card">
          <span>Pending</span>
          <strong>7</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Under review</span>
          <strong>4</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Approved this month</span>
          <strong>12</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Rejected this month</span>
          <strong>31</strong>
        </article>
      </section>

      <section className="conduct-panel">
        <div className="conduct-panel-header">
          <div>
            <h2>Appeal queue</h2>
            <p>Cases waiting for independent moderation review.</p>
          </div>
        </div>

        <div className="conduct-placeholder-content">
          <h3>Appeal management table</h3>
          <p>
            This section will show the player, original violation,
            enforcement action, appeal reason, reviewer, status, and final
            outcome.
          </p>
        </div>
      </section>
    </div>
  );
}