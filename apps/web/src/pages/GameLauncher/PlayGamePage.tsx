import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";

import {
  submitJumperResult,
  type SubmitJumperResultInput,
} from "../../api/jumperAnalyticsApi";

import "./PlayGamePage.css";

type GameManifest = {
  name: string;
  version: string;
  entryPoint: string;
  publishedAt: string;
};

type GameAvailability = "checking" | "ready" | "unavailable";
type LauncherState = "idle" | "loading" | "ready" | "unavailable";
type ResultNotice = {
  state: "saving" | "success" | "error";
  message: string;
};

type JumperCourseResult = SubmitJumperResultInput & {
  game_coin_balance: number;
};

type JumperCompletionMessage = {
  source: "jumper-3d";
  type: "jumper:course-completed";
  result: JumperCourseResult;
};

const configuredGameBasePath =
  import.meta.env.VITE_JUMPER_GAME_BASE_PATH ?? "/game";
const gameBasePath = configuredGameBasePath.replace(/\/+$/, "");
const manifestUrl = `${gameBasePath}/game-manifest.json`;
const defaultGameUrl = `${gameBasePath}/index.html`;

function isGameManifest(value: unknown): value is GameManifest {
  if (!value || typeof value !== "object") {
    return false;
  }

  const manifest = value as Partial<GameManifest>;

  return (
    manifest.name === "Jumper 3D" &&
    typeof manifest.version === "string" &&
    typeof manifest.entryPoint === "string" &&
    typeof manifest.publishedAt === "string"
  );
}

function isJumperCompletionMessage(
  value: unknown,
): value is JumperCompletionMessage {
  if (!value || typeof value !== "object") {
    return false;
  }

  const message = value as Partial<JumperCompletionMessage>;
  const result = message.result as Partial<JumperCourseResult> | undefined;

  return (
    message.source === "jumper-3d"
    && message.type === "jumper:course-completed"
    && !!result
    && typeof result.client_result_id === "string"
    && result.client_result_id.length > 0
    && typeof result.level_name === "string"
    && result.level_name.trim().length > 0
    && Number.isInteger(result.level_played)
    && Number.isFinite(result.completion_time)
    && (result.completion_time ?? 0) > 0
    && Number.isInteger(result.final_score)
    && (result.final_score ?? -1) >= 0
    && Number.isInteger(result.coins_earned)
    && (result.coins_earned ?? -1) >= 0
    && Number.isInteger(result.game_coin_balance)
    && (result.game_coin_balance ?? -1) >= 0
    && result.completed === true
  );
}

function formatRunTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toFixed(3).padStart(6, "0")}`;
}

function PlayGamePage() {
  const [availability, setAvailability] =
    useState<GameAvailability>("checking");
  const [manifest, setManifest] = useState<GameManifest | null>(null);
  const [availabilityError, setAvailabilityError] = useState("");
  const [launcherState, setLauncherState] =
    useState<LauncherState>("idle");
  const [isExpanded, setIsExpanded] = useState(false);
  const [frameKey, setFrameKey] = useState(0);
  const [resultNotice, setResultNotice] = useState<ResultNotice | null>(null);
  const gameFrameRef = useRef<HTMLIFrameElement>(null);
  const processedResultIds = useRef(new Set<string>());
  const resultAcknowledgements = useRef(
    new Map<
      string,
      {
        ok: boolean;
        leaderboard_reset?: boolean;
        error?: string;
      }
    >(),
  );

  const gameUrl = useMemo(
    () => manifest?.entryPoint || defaultGameUrl,
    [manifest],
  );
  const gameOrigin = useMemo(
    () => new URL(gameUrl, window.location.href).origin,
    [gameUrl],
  );

  const checkGame = useCallback(async (signal?: AbortSignal) => {
    setAvailability("checking");
    setAvailabilityError("");

    try {
      const response = await fetch(manifestUrl, {
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal,
      });

      if (!response.ok) {
        throw new Error(`Game manifest returned HTTP ${response.status}.`);
      }

      const value: unknown = await response.json();
      if (!isGameManifest(value)) {
        throw new Error("The Jumper game manifest is missing or invalid.");
      }

      setManifest(value);
      setAvailability("ready");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      setManifest(null);
      setAvailability("unavailable");
      setAvailabilityError(
        error instanceof Error
          ? error.message
          : "The Jumper game is unavailable.",
      );
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void checkGame(controller.signal);

    return () => controller.abort();
  }, [checkGame]);

  useEffect(() => {
    function acknowledgeResult(
      resultId: string,
      acknowledgement: {
        ok: boolean;
        leaderboard_reset?: boolean;
        error?: string;
      },
    ) {
      const target = gameFrameRef.current?.contentWindow;
      if (!target) {
        return;
      }

      target.postMessage(
        {
          source: "cloudops-command-center",
          type: "jumper:result-ack",
          client_result_id: resultId,
          ...acknowledgement,
        },
        gameOrigin,
      );
    }

    function handleGameMessage(event: MessageEvent<unknown>) {
      if (
        event.origin !== gameOrigin
        || event.source !== gameFrameRef.current?.contentWindow
        || !isJumperCompletionMessage(event.data)
      ) {
        return;
      }

      const result = event.data.result;
      if (processedResultIds.current.has(result.client_result_id)) {
        const acknowledgement = resultAcknowledgements.current.get(
          result.client_result_id,
        );
        if (acknowledgement) {
          acknowledgeResult(result.client_result_id, acknowledgement);
        }
        return;
      }
      processedResultIds.current.add(result.client_result_id);

      setResultNotice({
        state: "saving",
        message: `Saving ${result.level_name} to GameOps analytics...`,
      });

      void submitJumperResult(result)
        .then((analytics) => {
          const reset = analytics.leaderboard_reset?.triggered === true;
          const acknowledgement = {
            ok: true,
            leaderboard_reset: reset,
          };
          resultAcknowledgements.current.set(
            result.client_result_id,
            acknowledgement,
          );
          if (resultAcknowledgements.current.size > 100) {
            const oldestResultId =
              resultAcknowledgements.current.keys().next().value;
            if (typeof oldestResultId === "string") {
              resultAcknowledgements.current.delete(oldestResultId);
            }
          }
          setResultNotice({
            state: "success",
            message: reset
              ? `Saved ${result.level_name}: ${result.coins_earned} coins, ${formatRunTime(result.completion_time)}, score ${result.final_score.toLocaleString()}. You reached #1, so your coin balance reset and you moved to the bottom.`
              : `Saved ${result.level_name}: ${result.coins_earned} coins, ${formatRunTime(result.completion_time)}, score ${result.final_score.toLocaleString()}. Your leaderboard rank is now #${analytics.current_player.rank}.`,
          });
          acknowledgeResult(result.client_result_id, acknowledgement);
        })
        .catch((error: unknown) => {
          processedResultIds.current.delete(result.client_result_id);
          const message =
            error instanceof Error
              ? error.message
              : "The run could not be saved.";
          setResultNotice({
            state: "error",
            message,
          });
          acknowledgeResult(result.client_result_id, {
            ok: false,
            error: message,
          });
        });
    }

    window.addEventListener("message", handleGameMessage);
    return () => window.removeEventListener("message", handleGameMessage);
  }, [gameOrigin]);

  const gameLoaded =
    launcherState === "loading" || launcherState === "ready";

  function launchEmbeddedGame() {
    if (availability !== "ready") {
      return;
    }

    setLauncherState("loading");
    setFrameKey((current) => current + 1);
  }

  function reloadGame() {
    setLauncherState("loading");
    setFrameKey((current) => current + 1);
  }

  function openGameInNewTab() {
    if (availability === "ready") {
      window.open(gameUrl, "_blank", "noopener,noreferrer");
    }
  }

  function closeGame() {
    setLauncherState("idle");
    setIsExpanded(false);
  }

  const statusLabel =
    availability === "checking"
      ? "Checking deployment..."
      : availability === "unavailable"
        ? "Not published"
        : {
            idle: "Ready to launch",
            loading: "Loading...",
            ready: "Game loaded",
            unavailable: "Unable to load",
          }[launcherState];

  return (
    <div className="jumper-play-page">
      <section className="jumper-hero">
        <div className="jumper-hero-glow jumper-hero-glow-one" />
        <div className="jumper-hero-glow jumper-hero-glow-two" />

        <div className="jumper-hero-copy">
          <div className="jumper-kicker">
            <span className="jumper-live-dot" />
            Jumper 3D browser experience
          </div>

          <h1>Launch into Jumper 3D</h1>
          <p>
            Play the deployed Jumper 3D build without leaving the GameOps
            control centre, or open it in a dedicated browser tab.
          </p>

          <div className="jumper-hero-actions">
            <button
              type="button"
              className="jumper-button jumper-button-primary"
              disabled={availability !== "ready"}
              onClick={launchEmbeddedGame}
            >
              <span aria-hidden="true">▶</span>
              {gameLoaded ? "Restart embedded game" : "Play now"}
            </button>

            <button
              type="button"
              className="jumper-button jumper-button-secondary"
              disabled={availability !== "ready"}
              onClick={openGameInNewTab}
            >
              Open in new tab
              <span aria-hidden="true">↗</span>
            </button>
          </div>
        </div>

        <div className="jumper-hero-art" aria-hidden="true">
          <div className="jumper-orbit jumper-orbit-outer" />
          <div className="jumper-orbit jumper-orbit-inner" />
          <div className="jumper-game-mark">J3D</div>
        </div>
      </section>

      <section className="jumper-stat-grid" aria-label="Game details">
        <article className="jumper-stat-card">
          <span className="jumper-stat-icon" aria-hidden="true">◉</span>
          <div>
            <span>Launcher status</span>
            <strong>{statusLabel}</strong>
          </div>
        </article>

        <article className="jumper-stat-card">
          <span className="jumper-stat-icon" aria-hidden="true">⌁</span>
          <div>
            <span>Platform</span>
            <strong>Web browser</strong>
          </div>
        </article>

        <article className="jumper-stat-card">
          <span className="jumper-stat-icon" aria-hidden="true">⚡</span>
          <div>
            <span>Environment</span>
            <strong>CloudFront</strong>
          </div>
        </article>

        <article className="jumper-stat-card jumper-url-card">
          <span className="jumper-stat-icon" aria-hidden="true">↗</span>
          <div>
            <span>Game endpoint</span>
            <strong title={gameUrl}>{gameUrl}</strong>
          </div>
        </article>
      </section>

      {resultNotice && (
        <section
          className={`jumper-result-notice jumper-result-notice-${resultNotice.state}`}
          aria-live="polite"
        >
          <div>
            <strong>
              {resultNotice.state === "saving"
                ? "Saving completed run"
                : resultNotice.state === "success"
                  ? "Analytics updated"
                  : "Analytics update failed"}
            </strong>
            <span>{resultNotice.message}</span>
          </div>
          {resultNotice.state === "success" && (
            <Link to="/gameops/game-launcher/analytics">
              View analytics and leaderboard
            </Link>
          )}
        </section>
      )}

      <section
        className={`jumper-game-shell${isExpanded ? " is-expanded" : ""}`}
      >
        <header className="jumper-game-toolbar">
          <div className="jumper-toolbar-title">
            <span
              className={`jumper-status-light jumper-status-${launcherState}`}
            />
            <div>
              <strong>Jumper 3D</strong>
              <span>{statusLabel}</span>
            </div>
          </div>

          <div className="jumper-toolbar-actions">
            {gameLoaded && (
              <>
                <button type="button" onClick={reloadGame}>
                  Reload
                </button>
                <button
                  type="button"
                  onClick={() => setIsExpanded((current) => !current)}
                >
                  {isExpanded ? "Exit full screen" : "Expand"}
                </button>
                <button type="button" onClick={closeGame}>
                  Close
                </button>
              </>
            )}
          </div>
        </header>

        {gameLoaded ? (
          <div className="jumper-frame-wrap">
            {launcherState === "loading" && (
              <div className="jumper-loading-overlay">
                <span className="jumper-spinner" />
                <strong>Loading Jumper 3D...</strong>
                <span>The deployed game is opening from /game/.</span>
              </div>
            )}

            <iframe
              ref={gameFrameRef}
              key={frameKey}
              src={gameUrl}
              title="Jumper 3D browser game"
              className="jumper-game-frame"
              allow="autoplay; fullscreen; gamepad"
              allowFullScreen
              onLoad={() => setLauncherState("ready")}
              onError={() => setLauncherState("unavailable")}
            />
          </div>
        ) : (
          <div className="jumper-game-placeholder">
            <div className="jumper-placeholder-grid" aria-hidden="true" />
            <div className="jumper-placeholder-content">
              <span className="jumper-placeholder-icon" aria-hidden="true">▲</span>
              {availability === "unavailable" ? (
                <>
                  <h2>Jumper 3D has not been published yet</h2>
                  <p>
                    Publish the game build to <code>/game/</code>, then check
                    the deployment again.
                  </p>
                  {availabilityError && <p>{availabilityError}</p>}
                  <button
                    type="button"
                    className="jumper-button jumper-button-primary"
                    onClick={() => void checkGame()}
                  >
                    CHECK GAME
                  </button>
                </>
              ) : (
                <>
                  <h2>Your next run starts here</h2>
                  <p>
                    The deployed game is ready. Start it inside the dashboard
                    or use the new-tab option for a larger view.
                  </p>
                  <button
                    type="button"
                    className="jumper-button jumper-button-primary"
                    disabled={availability !== "ready"}
                    onClick={launchEmbeddedGame}
                  >
                    {availability === "checking"
                      ? "CHECKING GAME..."
                      : "PLAY GAME"}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </section>

      {manifest && (
        <p className="jumper-game-version">
          Version {manifest.version} · Published{" "}
          {new Date(manifest.publishedAt).toLocaleString()}
        </p>
      )}
    </div>
  );
}

export default PlayGamePage;
