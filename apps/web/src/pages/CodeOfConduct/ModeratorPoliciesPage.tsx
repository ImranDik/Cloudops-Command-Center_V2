export default function ModeratorPoliciesPage() {
  return (
    <div className="conduct-page">
      <header className="conduct-page-header">
        <div>
          <p className="conduct-page-eyebrow">Internal moderation</p>
          <h1>Moderator Policies</h1>
          <p>
            Define how moderators review evidence, classify violations,
            document decisions, and escalate serious cases.
          </p>
        </div>

        <button type="button" className="conduct-primary-button">
          Add moderator policy
        </button>
      </header>

      <section className="conduct-metrics">
        <article className="conduct-metric-card">
          <span>Active policies</span>
          <strong>11</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Evidence standards</span>
          <strong>8</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Escalation policies</span>
          <strong>5</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Under review</span>
          <strong>2</strong>
        </article>
      </section>

      <section className="conduct-panel">
        <div className="conduct-panel-header">
          <div>
            <h2>Internal policy library</h2>
            <p>
              Guidance visible to moderators and administrators only.
            </p>
          </div>
        </div>

        <div className="conduct-placeholder-content">
          <h3>Investigation and evidence guidance</h3>
          <p>
            This section will include evidence requirements, confidence
            thresholds, escalation rules, conflict-of-interest guidance,
            and moderator note standards.
          </p>
        </div>
      </section>
    </div>
  );
}