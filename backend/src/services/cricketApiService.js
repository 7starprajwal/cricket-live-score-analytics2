const axios = require("axios");

const CRICKET_API_BASE_URL =
  process.env.CRICKET_API_BASE_URL || "https://api.cricapi.com/v1";

const CRICKET_API_KEY = process.env.CRICKET_API_KEY;

if (!CRICKET_API_KEY) {
  console.warn("WARNING: CRICKET_API_KEY is not configured.");
}

const cricketApi = axios.create({
  baseURL: CRICKET_API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: "application/json",
  },
});

/**
 * Removes the API key from anything that is logged or stored.
 * The provider echoes the key back inside its error responses.
 */
function redact(value) {
  if (!value || typeof value !== "object") return value;

  const copy = Array.isArray(value) ? [...value] : { ...value };

  for (const key of Object.keys(copy)) {
    if (/^api[-_]?key$/i.test(key)) {
      delete copy[key];
    } else if (copy[key] && typeof copy[key] === "object") {
      copy[key] = redact(copy[key]);
    }
  }

  return copy;
}

/**
 * Common API request helper.
 * Preserves provider error details (without the API key).
 */

/* FILE 6P.7 - Provider cooldown protection */

let cricketProviderResumeAt = 0;

function providerCooldownError(){

    const remainingSeconds = Math.max(
        1,
        Math.ceil(
            (cricketProviderResumeAt - Date.now()) / 1000
        )
    );

    const minutes = Math.ceil(
        remainingSeconds / 60
    );

    const error = new Error(
        "Live cricket updates are temporarily paused. " +
        "Please try again in approximately " +
        minutes +
        (minutes === 1 ? " minute." : " minutes.")
    );

    error.status = 503;

    error.code = "CRICKET_PROVIDER_COOLDOWN";

    error.retryAfter = remainingSeconds;

    return error;

}

async function request(endpoint, params = {}) {

    if(Date.now() < cricketProviderResumeAt){

        throw providerCooldownError();

    }

    try{

        return await requestProvider(
            endpoint,
            params
        );

    }catch(error){

        const message = String(
            error?.message || ""
        );

        const blocked =
            /blocked\s+for\s+(\d+)\s+minutes?/i.exec(
                message
            );

        const declared = Number(blocked?.[1] || 0) * 60;
        const retry = String(error.retryHeader || "").trim();
        const seconds = /^\d+$/.test(retry) ? Number(retry)
          : Math.ceil((Date.parse(retry) - Date.now()) / 1000);
        if (!declared && error.status !== 429) throw error;
        const wait = Math.max(declared, Number.isFinite(seconds) && seconds > 0 ? seconds : 0) || 60;
        cricketProviderResumeAt = Math.max(cricketProviderResumeAt, Date.now() + wait * 1000);
        console.warn("[Cricket API] Provider cooldown in seconds", wait);
        throw providerCooldownError();

    }

}

async function requestProvider(endpoint, params = {}) {
  try {
    if (!CRICKET_API_KEY) {
      const error = new Error(
        "CRICKET_API_KEY is missing. Configure it in backend/.env."
      );
      error.status = 500;
      error.endpoint = endpoint;
      throw error;
    }

    const response = await cricketApi.get(endpoint, {
      params: {
        ...params,
        apikey: CRICKET_API_KEY,
      },
    });

    const result = response.data;

    if (!result || result.status !== "success") {
      const providerMessage =
        result?.message ||
        result?.reason ||
        result?.error ||
        result?.info;

      const error = new Error(
        providerMessage ||
          `Cricket API rejected the request to ${endpoint}. ` +
            `Provider status: ${result?.status || "unknown"}.`
      );

      error.providerDetails = result || null;
      error.endpoint = endpoint;

      throw error;
    }

    return result;
  } catch (error) {
    const apiError = redact(
      error.response?.data ?? error.providerDetails ?? null
    );

    const message =
      apiError?.message ||
      apiError?.reason ||
      apiError?.error ||
      (typeof apiError?.info === "string" ? apiError.info : "") ||
      error.message ||
      "Cricket API request failed.";

    console.error(`Cricket API Error [${endpoint}]:`, {
      message,
      httpStatus: error.response?.status || null,
      providerStatus: apiError?.status || null,
      hits: apiError?.info?.hitsToday ?? null,
      hitsLimit: apiError?.info?.hitsLimit ?? null,
    });

    const apiException = new Error(message);

    apiException.status = error.response?.status || error.status || 502;
    apiException.retryHeader = error.response?.headers?.["retry-after"];
    apiException.endpoint = endpoint;
    apiException.details = apiError;

    // The original error carries the request URL with the key. Never attach it.
    throw apiException;
  }
}

async function getCurrentMatches(offset = 0) {
  return request("/currentMatches", { offset });
}

async function getSeries(offset = 0) {
  return request("/series", { offset });
}

async function getSeriesInfo(seriesId) {
  if (!seriesId) throw new Error("seriesId is required");
  return request("/series_info", { id: seriesId });
}

async function getMatchInfo(matchId) {
  if (!matchId) throw new Error("matchId is required");
  return request("/match_info", { id: matchId });
}

async function getMatchScorecard(matchId) {
  if (!matchId) throw new Error("matchId is required");
  return request("/match_scorecard", { id: matchId });
}

async function getMatchSquad(matchId) {
  if (!matchId) throw new Error("matchId is required");
  return request("/match_squad", { id: matchId });
}

async function getPlayerInfo(playerId) {
  if (!playerId) throw new Error("playerId is required");
  return request("/players_info", { id: playerId });
}

module.exports = {
  getCurrentMatches,
  getSeries,
  getSeriesInfo,
  getMatchInfo,
  getMatchScorecard,
  getMatchSquad,
  getPlayerInfo,
};