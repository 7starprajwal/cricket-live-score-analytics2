"use strict";

const cricketApi = require("./cricketApiService");

const OK_TTL_MS = 7 * 24 * 3600 * 1000;
const FAIL_TTL_MS = 10 * 60 * 1000; // do not retry a failure every click (quota)
const cache = new Map();

const pick = (obj, keys) => {
  for (const key of keys) {
    const value = obj?.[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
};

/** Maps the provider reply to a fixed shape. Missing values stay "". */
function normalizeProfile(response) {
  const d = response?.data ?? response ?? {};
  const image = pick(d, ["playerImg", "playerImage", "image"]);

  return {
    id: pick(d, ["id"]),
    name: pick(d, ["name", "playerName"]),
    role: pick(d, ["role", "playingRole"]),
    battingStyle: pick(d, ["battingStyle", "batting_style"]),
    bowlingStyle: pick(d, ["bowlingStyle", "bowling_style"]),
    country: pick(d, ["country", "nationality"]),
    dateOfBirth: pick(d, ["dateOfBirth", "dob"]),
    placeOfBirth: pick(d, ["placeOfBirth", "birthPlace"]),
    image: /^https?:\/\//i.test(image) ? image : "",
  };
}

async function getProfile(providerId) {
  const hit = cache.get(providerId);
  if (hit && hit.expires > Date.now()) {
    if (hit.error) throw hit.error;
    return hit.value;
  }

  try {
    const response = await cricketApi.getPlayerInfo(providerId);
    const value = normalizeProfile(response);
    cache.set(providerId, { value, expires: Date.now() + OK_TTL_MS });
    return value;
  } catch (error) {
    cache.set(providerId, { error, expires: Date.now() + FAIL_TTL_MS });
    throw error;
  }
}

module.exports = { getProfile, normalizeProfile };