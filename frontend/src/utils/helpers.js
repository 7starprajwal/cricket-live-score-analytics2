export const isEmpty = (value) => {
  if (value === null || value === undefined) {
    return true;
  }

  if (typeof value === "string") {
    return value.trim().length === 0;
  }

  if (Array.isArray(value)) {
    return value.length === 0;
  }

  if (typeof value === "object") {
    return Object.keys(value).length === 0;
  }

  return false;
};

export const getInitials = (name = "") => {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
};

export const capitalize = (value = "") => {
  if (!value) return "";

  return value.charAt(0).toUpperCase() + value.slice(1);
};

export const getMatchTypeLabel = (type) => {
  const labels = {
    test: "Test",
    odi: "ODI",
    t20: "T20",
    unknown: "Unknown",
  };

  return labels[type] || "Unknown";
};

export const getMatchState = (match) => {
  if (!match) return "unknown";

  if (match.matchEnded) {
    return "completed";
  }

  if (match.matchStarted) {
    return "live";
  }

  return "upcoming";
};

export const getTeamName = (team) => {
  if (!team) return "Unknown Team";

  if (typeof team === "string") {
    return team;
  }

  return team.name || team.shortName || "Unknown Team";
};

export const getPlayerName = (player) => {
  if (!player) return "Unknown Player";

  if (typeof player === "string") {
    return player;
  }

  return player.name || "Unknown Player";
};

export const calculateRunRate = (runs, balls) => {
  if (!balls || balls <= 0) {
    return 0;
  }

  return ((Number(runs) / Number(balls)) * 6).toFixed(2);
};

export const calculateRequiredRunRate = (
  target,
  currentRuns,
  remainingBalls
) => {
  if (!remainingBalls || remainingBalls <= 0) {
    return 0;
  }

  const requiredRuns = Number(target) - Number(currentRuns);

  return ((requiredRuns / Number(remainingBalls)) * 6).toFixed(2);
};

export const debounce = (callback, delay = 300) => {
  let timeoutId;

  return (...args) => {
    clearTimeout(timeoutId);

    timeoutId = setTimeout(() => {
      callback(...args);
    }, delay);
  };
};