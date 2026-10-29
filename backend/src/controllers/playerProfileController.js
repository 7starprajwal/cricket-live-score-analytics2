"use strict";

const { getProfile } = require("../services/playerProfileService");

const PROVIDER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getPlayerProfile(req, res) {
  const id = String(req.params.providerId || "").trim();

  if (!PROVIDER_ID.test(id)) {
    return res
      .status(400)
      .json({ success: false, message: "A provider player ID is required." });
  }

  try {
    const profile = await getProfile(id);
    return res.status(200).json({ success: true, data: profile });
  } catch (error) {
    console.error("Player profile error:", error.message);
    return res.status(error.status === 404 ? 404 : 502).json({
      success: false,
      message: "The data provider has no profile for this player right now.",
    });
  }
}

module.exports = { getPlayerProfile };