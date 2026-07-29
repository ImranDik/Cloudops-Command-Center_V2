(() => {
  "use strict";

  const GAME_SOURCE = "jumper-3d";
  const COMPLETION_MESSAGE = "jumper:course-completed";
  const ACKNOWLEDGEMENT_MESSAGE = "jumper:result-ack";
  const GAME_SAVE_KEY = "war-grounds-save";
  const processedPanels = new WeakSet();
  const panelRetryTimers = new WeakMap();
  const panelRetryCounts = new WeakMap();
  const pendingAcknowledgements = new Map();
  const MAX_PANEL_READ_ATTEMPTS = 20;
  const MAX_PARENT_SEND_ATTEMPTS = 5;
  let runStartCoinBalance = readGameCoinBalance();

  function readGameCoinBalance() {
    try {
      const saved = JSON.parse(localStorage.getItem(GAME_SAVE_KEY) || "{}");
      return Number.isFinite(saved.rewardPoints)
        ? Math.max(0, Math.trunc(saved.rewardPoints))
        : 0;
    } catch {
      return 0;
    }
  }

  function resultId() {
    if (typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }

    return `jumper-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function parseInteger(value) {
    const parsed = Number.parseInt(String(value).replace(/[^\d-]/g, ""), 10);
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
  }

  function parseCompletionTime(value) {
    const normalized = String(value).trim();
    const parts = normalized.split(":");

    if (parts.length === 2) {
      const minutes = Number.parseInt(parts[0], 10);
      const seconds = Number.parseFloat(parts[1]);
      const total = minutes * 60 + seconds;
      return Number.isFinite(total) && total > 0 ? total : null;
    }

    const seconds = Number.parseFloat(normalized);
    return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
  }

  function levelNumber(levelName) {
    const match = String(levelName).match(/\blevel\s*(\d+)\b/i);
    return match ? Math.max(1, parseInteger(match[1])) : 1;
  }

  function resultEntries(panel) {
    const entries = new Map();

    panel.querySelectorAll(".result-grid span").forEach((row) => {
      const valueElement = row.querySelector("b");
      if (!valueElement) {
        return;
      }

      const value = valueElement.textContent?.trim() || "";
      const fullText = row.textContent?.trim() || "";
      const valuePosition = fullText.lastIndexOf(value);
      const label = (
        valuePosition >= 0 ? fullText.slice(0, valuePosition) : fullText
      )
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      if (label && value) {
        entries.set(label, value);
      }
    });

    return entries;
  }

  function valueFor(entries, label) {
    const exact = entries.get(label);
    if (exact !== undefined) {
      return exact;
    }

    for (const [candidate, value] of entries) {
      if (candidate.endsWith(label)) {
        return value;
      }
    }

    return "";
  }

  function buildResult(panel) {
    const entries = resultEntries(panel);
    const levelName =
      valueFor(entries, "level played")
      || valueFor(entries, "course")
      || valueFor(entries, "map");
    const completionTime = parseCompletionTime(
      valueFor(entries, "time")
      || valueFor(entries, "time taken to do course")
      || valueFor(entries, "survived"),
    );
    const finalScore = parseInteger(
      valueFor(entries, "final score") || valueFor(entries, "reward points"),
    );
    const displayedBalance = valueFor(entries, "coin balance");
    const gameCoinBalance = displayedBalance
      ? parseInteger(displayedBalance)
      : readGameCoinBalance();
    const displayedRewardPoints = valueFor(entries, "reward points");
    const displayedCoins =
      valueFor(entries, "coins")
      || valueFor(entries, "coins collected");
    const balanceIncrease = Math.max(
      0,
      gameCoinBalance - runStartCoinBalance,
    );
    const coinsEarned = displayedRewardPoints
      ? parseInteger(displayedRewardPoints)
      : balanceIncrease > 0
        ? balanceIncrease
        : parseInteger(displayedCoins);

    if (!levelName || completionTime === null) {
      return null;
    }

    return {
      client_result_id: resultId(),
      level_played: levelNumber(levelName),
      level_name: levelName,
      completion_time: Number(completionTime.toFixed(3)),
      final_score: finalScore,
      coins_earned: coinsEarned,
      completed: true,
      game_coin_balance: gameCoinBalance,
    };
  }

  function setStatus(panel, message, state) {
    let status = panel.querySelector("[data-cloudops-telemetry-status]");
    if (!status) {
      status = document.createElement("p");
      status.dataset.cloudopsTelemetryStatus = "true";
      status.style.margin = "14px 0 0";
      status.style.fontSize = "0.85rem";
      status.style.fontWeight = "700";
      status.style.textAlign = "center";
      panel.append(status);
    }

    status.textContent = message;
    status.style.color =
      state === "success"
        ? "#6ee7b7"
        : state === "error"
          ? "#fda4af"
          : "#93c5fd";
  }

  function parentOrigin() {
    try {
      return document.referrer
        ? new URL(document.referrer).origin
        : window.location.origin;
    } catch {
      return window.location.origin;
    }
  }

  async function submitFromStandaloneGame(panel, result) {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setStatus(
        panel,
        "Launch Jumper 3D while signed in to CloudOps to save this run.",
        "error",
      );
      return;
    }

    setStatus(panel, "Saving this run to GameOps analytics...", "saving");

    try {
      const response = await fetch("/api/jumper/results", {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(result),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.error || `Analytics returned HTTP ${response.status}.`);
      }

      runStartCoinBalance = result.game_coin_balance;
      const reset = body.leaderboard_reset?.triggered === true;
      setStatus(
        panel,
        reset
          ? "Saved. You reached #1, so your coin ladder balance reset."
          : "Saved to GameOps analytics.",
        "success",
      );
    } catch (error) {
      setStatus(
        panel,
        error instanceof Error
          ? `GameOps could not save this run: ${error.message}`
          : "GameOps could not save this run.",
        "error",
      );
    }
  }

  function clearPendingAcknowledgement(clientResultId) {
    const pending = pendingAcknowledgements.get(clientResultId);
    if (!pending) {
      return null;
    }

    if (pending.timer !== null) {
      window.clearTimeout(pending.timer);
    }
    pendingAcknowledgements.delete(clientResultId);
    return pending;
  }

  function sendResultToParent(clientResultId) {
    const pending = pendingAcknowledgements.get(clientResultId);
    if (!pending) {
      return;
    }

    pending.attempts += 1;
    window.parent.postMessage(
      {
        source: GAME_SOURCE,
        type: COMPLETION_MESSAGE,
        result: pending.result,
      },
      parentOrigin(),
    );

    if (pending.attempts < MAX_PARENT_SEND_ATTEMPTS) {
      pending.timer = window.setTimeout(
        () => sendResultToParent(clientResultId),
        1500,
      );
    } else {
      pending.timer = null;
      setStatus(
        pending.panel,
        "GameOps did not acknowledge this run. Keep this result open and retry from the launcher.",
        "error",
      );
    }
  }

  function schedulePanelRetry(panel) {
    if (
      processedPanels.has(panel)
      || panelRetryTimers.has(panel)
    ) {
      return;
    }

    const attempts = panelRetryCounts.get(panel) || 0;
    if (attempts >= MAX_PANEL_READ_ATTEMPTS) {
      setStatus(panel, "This result could not be read by GameOps.", "error");
      return;
    }

    panelRetryCounts.set(panel, attempts + 1);
    const timer = window.setTimeout(() => {
      panelRetryTimers.delete(panel);
      reportCompletion(panel);
    }, 100);
    panelRetryTimers.set(panel, timer);
  }

  function reportCompletion(panel) {
    if (processedPanels.has(panel)) {
      return;
    }

    const result = buildResult(panel);
    if (!result) {
      schedulePanelRetry(panel);
      return;
    }

    processedPanels.add(panel);
    if (window.parent !== window) {
      pendingAcknowledgements.set(result.client_result_id, {
        panel,
        result,
        attempts: 0,
        timer: null,
      });
      setStatus(panel, "Saving this run to GameOps analytics...", "saving");
      sendResultToParent(result.client_result_id);
      return;
    }

    void submitFromStandaloneGame(panel, result);
  }

  function scanForCompletion() {
    document
      .querySelectorAll(".level-complete-panel")
      .forEach((panel) => reportCompletion(panel));
  }

  window.addEventListener("message", (event) => {
    if (
      event.source !== window.parent
      || event.origin !== parentOrigin()
      || !event.data
      || event.data.source !== "cloudops-command-center"
      || event.data.type !== ACKNOWLEDGEMENT_MESSAGE
    ) {
      return;
    }

    const pending = clearPendingAcknowledgement(
      event.data.client_result_id,
    );
    if (!pending) {
      return;
    }

    if (event.data.ok) {
      runStartCoinBalance = readGameCoinBalance();
      setStatus(
        pending.panel,
        event.data.leaderboard_reset
          ? "Saved. You reached #1, so your coin ladder balance reset."
          : "Saved to GameOps analytics.",
        "success",
      );
    } else {
      setStatus(
        pending.panel,
        event.data.error
          ? `GameOps could not save this run: ${event.data.error}`
          : "GameOps could not save this run.",
        "error",
      );
    }
  });

  new MutationObserver(scanForCompletion).observe(document.documentElement, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  scanForCompletion();
})();
