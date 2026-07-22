export default function GameRulesPage() {
  return (
    <div className="conduct-page">
      <header className="conduct-page-header">
        <div>
          <p className="conduct-page-eyebrow">Player-facing policy</p>
          <h1>Game Rules</h1>
          <p>
            Create and manage the rules players must follow while using the
            game, community services, chat, and online features.
          </p>
        </div>

        <button type="button" className="conduct-primary-button">
          Add game rule
        </button>
      </header>

      <section className="conduct-metrics">
        <article className="conduct-metric-card">
          <span>Published</span>
          <strong>18</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Draft rules</span>
          <strong>3</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Critical rules</span>
          <strong>6</strong>
        </article>

        <article className="conduct-metric-card">
          <span>Archived</span>
          <strong>4</strong>
        </article>
      </section>

      <section className="conduct-panel">
        <div className="conduct-panel-header">
          <div>
            <h2>Player rules library</h2>
            <p>Search, edit, publish, and archive player-facing rules.</p>
          </div>

          <button type="button" className="conduct-secondary-button">
            Filter rules
          </button>
        </div>

        <div className="conduct-placeholder-content">
          <h3>Rule management table</h3>
          <p>
            This section will contain rules such as no cheating, no
            harassment, no griefing, no exploiting, and no inappropriate
            player content.
          </p>
        </div>
      </section>
    </div>
  );
}