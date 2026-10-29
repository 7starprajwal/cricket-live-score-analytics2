const fs = require("fs");
const path = require("path");

const DATA_DIR = "D:\\Final_project_cricket_data\\processed";

const MATCH_INDEX_FILE = path.join(
  DATA_DIR,
  "historical_matches.csv"
);

const DELIVERIES_FILE = path.join(
  DATA_DIR,
  "deliveries.csv"
);

function parseCSVLine(line) {
  const result = [];
  let current = "";
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (insideQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === "," && !insideQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current);

  return result;
}

function loadHistoricalMatches() {
  if (!fs.existsSync(MATCH_INDEX_FILE)) {
    throw new Error(
      `Historical match index not found: ${MATCH_INDEX_FILE}`
    );
  }

  const content = fs.readFileSync(MATCH_INDEX_FILE, "utf8");

  const lines = content
    .split(/\r?\n/)
    .filter(Boolean);

  if (lines.length <= 1) {
    return [];
  }

  const headers = parseCSVLine(lines[0]);

  return lines.slice(1).map((line) => {
    const values = parseCSVLine(line);
    const match = {};

    headers.forEach((header, index) => {
      match[header] = values[index] || null;
    });

    return match;
  });
}

function searchHistoricalMatches({
  query = "",
  type = "",
  season = "",
  page = 1,
  limit = 20,
} = {}) {
  const matches = loadHistoricalMatches();

  const normalizedQuery = String(query).trim().toLowerCase();
  const normalizedType = String(type).trim().toLowerCase();
  const normalizedSeason = String(season).trim().toLowerCase();

  let filtered = matches;

  if (normalizedQuery) {
    filtered = filtered.filter((match) => {
      const searchableText = [
        match.match_id,
        match.team,
        match.opposition,
        match.venue,
        match.city,
        match.season,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(normalizedQuery);
    });
  }

  if (normalizedType) {
    filtered = filtered.filter(
      (match) =>
        String(match.match_type || "").toLowerCase() ===
        normalizedType
    );
  }

  if (normalizedSeason) {
    filtered = filtered.filter(
      (match) =>
        String(match.season || "").toLowerCase() ===
        normalizedSeason
    );
  }

  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(
    Math.max(Number(limit) || 20, 1),
    100
  );

  const total = filtered.length;
  const start = (safePage - 1) * safeLimit;
  const data = filtered.slice(start, start + safeLimit);

  return {
    data,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
      hasNextPage: start + safeLimit < total,
      hasPreviousPage: safePage > 1,
    },
  };
}

function getHistoricalMatch(matchId) {
  const matches = loadHistoricalMatches();

  const normalizedId = String(matchId).trim();

  return (
    matches.find(
      (match) => String(match.match_id).trim() === normalizedId
    ) || null
  );
}

module.exports = {
  MATCH_INDEX_FILE,
  DELIVERIES_FILE,
  loadHistoricalMatches,
  searchHistoricalMatches,
  getHistoricalMatch,
};
