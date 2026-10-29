
import api from "./api";

const DATABASE_MATCH_LIMIT = 100;

/**
 * Returns a consistent API response shape.
 */
const successResponse = (data, message = "Data retrieved successfully") => ({
  success: true,
  message,
  data,
});

/**
 * Extracts the payload from the backend response.
 */
const extractPayload = (response) => response?.data ?? response;

/**
 * Fetches current matches.
 */
export const getCurrentMatches = async () => {
  const response = await api.get("/cricket/matches/current");
  return response.data;
};

/**
 * Loads match details.
 * If the provider-backed endpoint fails, use the stored database record.
 */
export const getMatchDetails = async (matchId) => {
  try {
    const response = await api.get(
      `/cricket/matches/${encodeURIComponent(matchId)}`
    );

    return response.data;
  } catch (primaryError) {
    console.warn(
      "Match details provider request failed. Trying database fallback."
    );

    try {
      const response = await api.get("/cricket/database/matches", {
        params: {
          limit: DATABASE_MATCH_LIMIT,
          page: 1,
        },
      });

      const payload = extractPayload(response.data);
      const matches = payload?.matches ?? payload?.data?.matches ?? [];

      const match = matches.find(
        (item) =>
          String(item.matchId ?? item.id ?? item._id) === String(matchId)
      );

      if (match) {
        return successResponse(
          {
            ...match,
            fallback: true,
            providerUnavailable: true,
          },
          "Showing stored match details because the cricket provider is unavailable"
        );
      }
    } catch (fallbackError) {
      console.error(
        "Database fallback for match details failed:",
        fallbackError.message
      );
    }

    throw primaryError;
  }
};

/**
 * Loads the scorecard.
 * A scorecard failure should be handled separately by the page.
 */
export const getMatchScorecard = async (matchId) => {
  const response = await api.get(
    `/cricket/matches/${encodeURIComponent(matchId)}/scorecard`
  );

  return response.data;
};

/**
 * Loads squads.
 */
export const getMatchSquad = async (matchId) => {
  const response = await api.get(
    `/cricket/matches/${encodeURIComponent(matchId)}/squad`
  );

  return response.data;
};

/**
 * Loads historical ball-by-ball data.
 */
export const getHistoricalBalls = async (matchId, innings = 1) => {
  const response = await api.get(
    `/cricket/historical/matches/${encodeURIComponent(
      matchId
    )}/innings/${innings}/balls`
  );

  return response.data;
};

/**
 * Loads a historical scorecard.
 */
export const getHistoricalScorecard = async (matchId) => {
  const response = await api.get(
    `/cricket/historical/matches/${encodeURIComponent(
      matchId
    )}/scorecard`
  );

  return response.data;
};

/**
 * Loads matches already stored in the database.
 */
export const getDatabaseMatches = async (params = {}) => {
  const response = await api.get("/cricket/database/matches", {
    params,
  });

  return response.data;
};
