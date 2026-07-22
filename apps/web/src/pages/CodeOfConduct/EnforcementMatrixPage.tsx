export default function EnforcementMatrixPage() {
  return (
    <div className="conduct-page">
      <header className="conduct-page-header">
        <div>
          <p className="conduct-page-eyebrow">Penalty standards</p>
          <h1>Enforcement Matrix</h1>
          <p>
            Standardise penalties for first offences, repeat offences, and
            severe violations across every report category.
          </p>
        </div>

        <button type="button" className="conduct-primary-button">
          Add enforcement rule
        </button>
      </header>

      <section className="conduct-metrics">
        <article className="conduct-metric-card">
          <span>Violation categories</span>
          <strong>12</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Automatic penalties</span>
          <strong>8</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Escalation required</span>
          <strong>5</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Pending changes</span>
          <strong>2</strong>
        </article>
      </section>

      <section className="conduct-panel">
        <div className="conduct-panel-header">
          <div>
            <h2>Penalty matrix</h2>
            <p>
              Compare recommended actions by violation and offence level.
            </p>
          </div>
        </div>

        <div className="conduct-placeholder-content">
          <h3>Violation-to-penalty mapping</h3>
          <p>
            This section will contain rows for toxicity, harassment,
            griefing, exploiting, cheating, spam, and other violations.
          </p>
        </div>
      </section>
    </div>
  );
}