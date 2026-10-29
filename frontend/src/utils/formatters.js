export const formatNumber = (value) => {
  if (value === null || value === undefined || value === "") {
    return "0";
  }

  return new Intl.NumberFormat("en-IN").format(Number(value));
};

export const formatPercentage = (value, decimals = 1) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "0%";
  }

  return `${Number(value).toFixed(decimals)}%`;
};

export const formatDate = (date) => {
  if (!date) return "N/A";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "N/A";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatDateTime = (date) => {
  if (!date) return "N/A";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "N/A";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatStrikeRate = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "0.00";
  }

  return Number(value).toFixed(2);
};

export const formatAverage = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "0.00";
  }

  return Number(value).toFixed(2);
};

export const formatOvers = (balls) => {
  if (balls === null || balls === undefined || Number.isNaN(Number(balls))) {
    return "0.0";
  }

  const totalBalls = Number(balls);
  const overs = Math.floor(totalBalls / 6);
  const remainingBalls = totalBalls % 6;

  return `${overs}.${remainingBalls}`;
};

export const formatMatchStatus = (status) => {
  if (!status) return "Unknown";

  return status
    .toString()
    .trim()
    .replace(/\s+/g, " ");
};

export const truncateText = (text, maxLength = 100) => {
  if (!text) return "";

  if (text.length <= maxLength) {
    return text;
  }

  return `${text.substring(0, maxLength).trim()}...`;
};