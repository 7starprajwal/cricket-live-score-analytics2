const PlayerStatistics = require("../models/PlayerStatistics");
const {
  buildNamePatterns,
  surnameOnlyPattern,
  firstInitialMatches,
} = require("../utils/playerNameMatch");

const ALLOWED_CATEGORIES = [
  "runs",
  "average",
  "strikeRate",
  "hundreds",
  "fifties",
  "highestScore",
  "fours",
  "sixes",
  "wickets",
  "economy",
  "bowlingAverage",
  "bowlingStrikeRate",
  "fiveWickets",
  "tenWickets",
];

const ALLOWED_FORMATS = ["test", "odi", "t20", "career"];

const PLAYER_FIELDS =
  "playerId playerName country role career formats";

/**
 * Parse and validate a ranking limit.
 * Defaults to 10 when omitted and caps the maximum at 100.
 */
function parseLimit(value) {
  if (value === undefined || value === "") {
    return { value: 10, valid: true };
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return {
      value: null,
      valid: false,
      message: "Limit must be a positive integer.",
    };
  }

  return {
    value: Math.min(parsed, 100),
    valid: true,
  };
}

/**
 * GET /api/stats/players/:playerId
 *
 * Fetch statistics for one player.
 */
async function getPlayerStatistics(req, res) {
  try {
    const playerId = String(req.params.playerId || "").trim();

    if (!playerId) {
      return res.status(400).json({
        success: false,
        message: "Player ID is required.",
      });
    }

    const player = await PlayerStatistics.findOne({
      playerId,
    }).lean();

    if (!player) {
      return res.status(404).json({
        success: false,
        message: "Player statistics not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: player,
    });
  } catch (error) {
    console.error(
      "Get player statistics error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch player statistics.",
    });
  }
}

const toCandidate = (player) => ({
  playerId: player.playerId,
  playerName: player.playerName,
  country: player.country || "",
});

/**
 * GET /api/stats/players/resolve?name=Virat%20Kohli&team=India
 *
 * Finds the dataset player for a name from the live provider. The
 * dataset stores abbreviated names ("V Kohli", "SS Iyer"), so a full
 * name is matched in three steps, each only if the previous found nothing:
 *   1. exact name
 *   2. initials + surname built from every given name ("V Kohli")
 *   3. same surname and the same FIRST initial ("SS Iyer" for "Shreyas Iyer")
 *
 * Always answers 200 with data.status:
 *   exact       one dataset player has exactly this name
 *   abbreviated one dataset player has this initials + surname
 *   initial     one dataset player has this surname and first initial
 *   ambiguous   several players match; none is chosen
 *   none        no dataset player matches
 *
 * Every status except "exact" is a name match, not an ID match, and the
 * page labels it that way. `data.countryChecked` says whether the team
 * name could be compared with a recorded country.
 */
async function resolvePlayer(req, res) {
  try {
    const name = String(req.query.name || "").trim();
    const team = String(req.query.team || "").trim().toLowerCase();

    if (!name || name.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Provide a player name (up to 100 characters).",
      });
    }

    const { exact, abbreviated } = buildNamePatterns(name);

    const respond = (status, candidates, match = null) =>
      res.status(200).json({
        success: true,
        data: {
          status,
          match,
          candidates,
          countryChecked: Boolean(
            match && match.country && team && match.country.toLowerCase() === team
          ),
        },
      });

    const find = (pattern, limit = 6) =>
      PlayerStatistics.find({ playerName: pattern })
        .select("playerId playerName country")
        .limit(limit)
        .lean();

    const choose = (rows) => {
      if (rows.length === 1) return rows[0];

      // Several rows: the team may single out one by country.
      if (team) {
        const byCountry = rows.filter(
          (row) => String(row.country || "").trim().toLowerCase() === team
        );
        if (byCountry.length === 1) return byCountry[0];
      }

      return null;
    };

    const attempt = (status, rows) => {
      const chosen = choose(rows);

      return chosen
        ? respond(status, rows.map(toCandidate), toCandidate(chosen))
        : respond("ambiguous", rows.map(toCandidate));
    };

    // 1. Exact
    const exactRows = exact ? await find(exact) : [];
    if (exactRows.length > 0) return attempt("exact", exactRows);

    // 2. All given names as initials
    const shortRows = abbreviated ? await find(abbreviated) : [];
    if (shortRows.length > 0) return attempt("abbreviated", shortRows);

    // 3. Same surname, same first initial
    const broad = surnameOnlyPattern(name);
    const broadRows = broad ? await find(broad, 30) : [];
    const initialRows = broadRows.filter((row) =>
      firstInitialMatches(row.playerName, name)
    );

    if (initialRows.length > 0) return attempt("initial", initialRows.slice(0, 6));

    return respond("none", []);
  } catch (error) {
    console.error("Resolve player error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to look up the player.",
    });
  }
}

/**
 * GET /api/stats/players/top
 *
 * Examples:
 * ?category=runs&format=career&limit=10
 * ?category=wickets&format=odi&limit=20
 * ?category=economy&format=t20
 */
async function getTopPlayers(req, res) {
  try {
    const category = String(
      req.query.category || "runs"
    ).trim();

    const format = String(
      req.query.format || "career"
    )
      .trim()
      .toLowerCase();

    const limitResult = parseLimit(req.query.limit);

    if (!ALLOWED_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Allowed categories: ${ALLOWED_CATEGORIES.join(
          ", "
        )}.`,
      });
    }

    if (!ALLOWED_FORMATS.includes(format)) {
      return res.status(400).json({
        success: false,
        message: "Invalid format. Use test, odi, t20 or career.",
      });
    }

    if (!limitResult.valid) {
      return res.status(400).json({
        success: false,
        message: limitResult.message,
      });
    }

    const safeLimit = limitResult.value;

    const statsField =
      format === "career" ? "career" : `formats.${format}`;

    const field = `${statsField}.${category}`;

    /*
     * Qualification rules reduce misleading rankings from
     * players with very small samples.
     */
    const qualification = {};

    if (category === "average" || category === "strikeRate") {
      qualification[`${statsField}.innings`] = {
        $gte: 50,
      };
    }

    if (category === "runs") {
      qualification[`${statsField}.innings`] = {
        $gte: 10,
      };
    }

    if (
      category === "economy" ||
      category === "bowlingAverage" ||
      category === "bowlingStrikeRate" ||
      category === "wickets"
    ) {
      qualification[`${statsField}.ballsBowled`] = {
        $gte: 300,
      };
    }

    /*
     * Lower values are better for these bowling metrics.
     * All other categories are ranked in descending order.
     */
    const ascendingCategories = new Set([
      "economy",
      "bowlingAverage",
      "bowlingStrikeRate",
    ]);

    const sortOrder = ascendingCategories.has(category) ? 1 : -1;

    const query = {
      ...qualification,
      [field]: {
        $gt: 0,
      },
    };

    const players = await PlayerStatistics.find(query)
      .sort({
        [field]: sortOrder,
        playerName: 1,
      })
      .limit(safeLimit)
      .select(PLAYER_FIELDS)
      .lean();

    const data = players.map((player) => {
      const selectedStats =
        format === "career"
          ? player.career
          : player.formats?.[format];

      return {
        playerId: player.playerId,
        playerName: player.playerName,
        country: player.country || "",
        role: player.role || "unknown",
        format,
        category,
        value: selectedStats?.[category] ?? 0,
        stats: selectedStats || {},
      };
    });

    return res.status(200).json({
      success: true,
      data,
      meta: {
        category,
        format,
        limit: safeLimit,
        count: data.length,
      },
    });
  } catch (error) {
    console.error("Get top players error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch top players.",
    });
  }
}

/**
 * GET /api/stats/players/compare?ids=id1,id2
 *
 * Compare between 2 and 5 unique players.
 */
async function comparePlayers(req, res) {
  try {
    const idsParam = req.query.ids;

    if (
      typeof idsParam !== "string" ||
      !idsParam.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide player IDs using ?ids=id1,id2.",
      });
    }

    const playerIds = [
      ...new Set(
        idsParam
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean)
      ),
    ];

    if (playerIds.length < 2) {
      return res.status(400).json({
        success: false,
        message: "At least 2 unique player IDs are required.",
      });
    }

    if (playerIds.length > 5) {
      return res.status(400).json({
        success: false,
        message: "A maximum of 5 players can be compared.",
      });
    }

    const players = await PlayerStatistics.find({
      playerId: {
        $in: playerIds,
      },
    })
      .select(PLAYER_FIELDS)
      .lean();

    // Preserve the order in which IDs were requested.
    const playersById = new Map(
      players.map((player) => [player.playerId, player])
    );

    const data = playerIds
      .map((playerId) => playersById.get(playerId))
      .filter(Boolean);

    return res.status(200).json({
      success: true,
      data,
      meta: {
        requested: playerIds.length,
        found: data.length,
        missing: playerIds.filter(
          (playerId) => !playersById.has(playerId)
        ),
      },
    });
  } catch (error) {
    console.error("Compare players error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to compare players.",
    });
  }
}

module.exports = {
  getPlayerStatistics,
  getTopPlayers,
  comparePlayers,
  resolvePlayer,
};