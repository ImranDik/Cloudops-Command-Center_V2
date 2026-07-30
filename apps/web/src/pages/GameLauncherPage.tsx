import { useCallback, useEffect, useState } from "react";

import "./GameLauncherPage.css";

type GameManifest = {
  name: string;
  version: string;
  entryPoint: string;
  publishedAt: string;
};

type GameStatus = "checking" | "ready" | "unavailable";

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

export default function GameLauncherPage() {
  const [status, setStatus] = useState<GameStatus>("checking");
  const [manifest, setManifest] = useState<GameManifest | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const checkGame = useCallback(async (signal?: AbortSignal) => {
    setStatus("checking");
    setErrorMessage("");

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
      setStatus("ready");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      setManifest(null);
      setStatus("unavailable");
      setErrorMessage(
        error instanceof Error ? error.message : "The Jumper game is unavailable.",
      );
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void checkGame(controller.signal);

    return () => controller.abort();
  }, [checkGame]);

  const gameUrl = manifest?.entryPoint || defaultGameUrl;

  return (
    <section className="game-launcher">
      <header className="game-launcher__header">
        <div>
          <p className="game-launcher__eyebrow">CloudOps GameOps</p>
          <h1>Jumper 3D</h1>
          <p className="game-launcher__description">
            Launch the browser-based parkour game without leaving the command
            center.
          </p>
        </div>

        <div className="game-launcher__actions">
          <button
            className="game-launcher__button"
            disabled={status === "checking"}
            onClick={() => void checkGame()}
            type="button"
          >
            Check game
          </button>
          {status === "ready" && (
            <a
              className="game-launcher__button game-launcher__button--primary"
              href={gameUrl}
              rel="noreferrer"
              target="_blank"
            >
              Open full screen
            </a>
          )}
        </div>
      </header>

      <div className="game-launcher__shell">
        {status === "checking" && (
          <div className="game-launcher__message" role="status">
            <span className="game-launcher__spinner" aria-hidden="true" />
            Checking the deployed game…
          </div>
        )}

        {status === "unavailable" && (
          <div className="game-launcher__message" role="alert">
            <strong>Jumper 3D has not been published yet.</strong>
            <span>
              Publish the recovered game build to <code>/game/</code>, then
              choose <strong>Check game</strong>.
            </span>
            {errorMessage && (
              <span className="game-launcher__error">{errorMessage}</span>
            )}
          </div>
        )}

        {status === "ready" && (
          <iframe
            allow="autoplay; fullscreen; gamepad"
            allowFullScreen
            className="game-launcher__frame"
            src={gameUrl}
            title="Jumper 3D game"
          />
        )}
      </div>

      {manifest && (
        <p className="game-launcher__version">
          Version {manifest.version} · Published{" "}
          {new Date(manifest.publishedAt).toLocaleString()}
        </p>
      )}
    </section>
  );
}
