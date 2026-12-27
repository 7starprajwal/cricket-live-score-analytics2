/**
 * ============================================================
 * CRICKET ANALYTICS PLATFORM
 * COMPETITION DATABASE COLLECTION CONFIGURATION
 * ============================================================
 *
 * Supported database versions
 *
 * v1 - Original competition statistics
 * v2 - Corrected competition statistics
 *
 * Environment variable
 *
 * COMPETITION_DATA_VERSION=v1
 * COMPETITION_DATA_VERSION=v2
 *
 * Configuration changes require a backend restart.
 * ============================================================
 */

// ============================================================
// AVAILABLE COLLECTION VERSIONS
// ============================================================

const COLLECTION_VERSIONS = Object.freeze({

  v1: Object.freeze({

    version: "v1",

    label: "Original competition statistics",

    competitions: "competitions",

    statistics: "competitionstatistics",

    corrected: false,

  }),

  v2: Object.freeze({

    version: "v2",

    label: "Corrected competition statistics",

    competitions:
      "competitions_v2_stage_1797858025759_e84bfef9",

    statistics:
      "competitionstatistics_v2_stage_1797858025759_e84bfef9",

    corrected: true,

  }),

});

// ============================================================
// SUPPORTED VERSIONS
// ============================================================

const SUPPORTED_VERSIONS = Object.freeze(
  Object.keys(COLLECTION_VERSIONS)
);

const DEFAULT_VERSION = "v1";

// ============================================================
// NORMALIZE DATABASE VERSION
// ============================================================

function normalizeVersion(value) {

  if (value === undefined || value === null) {

    return DEFAULT_VERSION;

  }

  if (typeof value !== "string") {

    throw new TypeError(
      "Competition data version must be a string"
    );

  }

  const version = value.trim().toLowerCase();

  if (!SUPPORTED_VERSIONS.includes(version)) {

    throw new Error(
      "Invalid COMPETITION_DATA_VERSION. " +
      "Supported values are v1 and v2."
    );

  }

  return version;

}

// ============================================================
// GET COLLECTION CONFIGURATION
// ============================================================

function getCompetitionCollections(version) {

  const normalized = normalizeVersion(version);

  return COLLECTION_VERSIONS[normalized];

}

// ============================================================
// ACTIVE DATABASE VERSION
// ============================================================

const ACTIVE_VERSION = normalizeVersion(
  process.env.COMPETITION_DATA_VERSION
);

const ACTIVE_COLLECTIONS = getCompetitionCollections(
  ACTIVE_VERSION
);

// ============================================================
// ACTIVE COLLECTION NAMES
// ============================================================

const COMPETITION_COLLECTION =
  ACTIVE_COLLECTIONS.competitions;

const COMPETITION_STATISTICS_COLLECTION =
  ACTIVE_COLLECTIONS.statistics;

// ============================================================
// CONFIGURATION INFORMATION
// ============================================================

function getCompetitionDatabaseInfo() {

  return {

    version: ACTIVE_VERSION,

    label: ACTIVE_COLLECTIONS.label,

    corrected: ACTIVE_COLLECTIONS.corrected,

    competitions: COMPETITION_COLLECTION,

    statistics: COMPETITION_STATISTICS_COLLECTION,

    supportedVersions: [...SUPPORTED_VERSIONS],

  };

}

// ============================================================
// DATABASE VERSION HELPERS
// ============================================================

function isOriginalCompetitionDatabase() {

  return ACTIVE_VERSION === "v1";

}

function isCorrectedCompetitionDatabase() {

  return ACTIVE_VERSION === "v2";

}

// ============================================================
// VERIFY COLLECTION AVAILABILITY
// ============================================================

async function verifyCompetitionCollections(
  db,
  version = ACTIVE_VERSION
) {

  if (

    !db ||

    typeof db.collection !== "function" ||

    typeof db.listCollections !== "function"

  ) {

    throw new Error(
      "A connected MongoDB database is required"
    );

  }

  const selected = getCompetitionCollections(
    version
  );

  const requiredNames = [

    selected.competitions,

    selected.statistics,

  ];

  const collections = await db.listCollections(

    {},

    {
      nameOnly: true,
    }

  ).toArray();

  // MONGODB COLLECTION FILTER COMPATIBILITY

  const availableNames = new Set(

    collections

      .map(collection => collection.name)

      .filter(name => requiredNames.includes(name))

  );

  const missingCollections = requiredNames.filter(

    name => !availableNames.has(name)

  );

  if (missingCollections.length > 0) {

    throw new Error(

      "Missing competition collections for " +

      selected.version +

      ": " +

      missingCollections.join(", ")

    );

  }

  const competitionCollection = db.collection(
    selected.competitions
  );

  const statisticsCollection = db.collection(
    selected.statistics
  );

  const [

    competitionCount,

    statisticsCount,

  ] = await Promise.all([

    competitionCollection.countDocuments({}),

    statisticsCollection.countDocuments({}),

  ]);

  if (competitionCount === 0) {

    throw new Error(
      "Selected competition collection is empty"
    );

  }

  if (statisticsCount === 0) {

    throw new Error(
      "Selected statistics collection is empty"
    );

  }

  return {

    success: true,

    version: selected.version,

    label: selected.label,

    corrected: selected.corrected,

    competitions: {

      collection: selected.competitions,

      count: competitionCount,

    },

    statistics: {

      collection: selected.statistics,

      count: statisticsCount,

    },

  };

}

// ============================================================
// VERIFY MODEL COLLECTION BINDINGS
// ============================================================

function verifyCompetitionModelBindings(
  Competition,
  CompetitionStatistics
) {

  if (

    !Competition?.collection ||

    !CompetitionStatistics?.collection

  ) {

    throw new Error(
      "Both competition models are required"
    );

  }

  const actualCompetitionCollection =
    Competition.collection.name;

  const actualStatisticsCollection =
    CompetitionStatistics.collection.name;

  if (

    actualCompetitionCollection !==
    COMPETITION_COLLECTION

  ) {

    throw new Error(

      "Competition model collection mismatch. " +

      "Expected " +

      COMPETITION_COLLECTION +

      ", received " +

      actualCompetitionCollection

    );

  }

  if (

    actualStatisticsCollection !==
    COMPETITION_STATISTICS_COLLECTION

  ) {

    throw new Error(

      "CompetitionStatistics model collection mismatch. " +

      "Expected " +

      COMPETITION_STATISTICS_COLLECTION +

      ", received " +

      actualStatisticsCollection

    );

  }

  return {

    success: true,

    version: ACTIVE_VERSION,

    competitions: actualCompetitionCollection,

    statistics: actualStatisticsCollection,

  };

}

// ============================================================
// PRINT CONFIGURATION SUMMARY
// ============================================================

function printCompetitionDatabaseInfo() {

  console.log(
    "================================================"
  );

  console.log(
    "CRICKET COMPETITION DATABASE"
  );

  console.log(
    "================================================"
  );

  console.log(
    "Version:",
    ACTIVE_VERSION
  );

  console.log(
    "Dataset:",
    ACTIVE_COLLECTIONS.label
  );

  console.log(
    "Competition collection:",
    COMPETITION_COLLECTION
  );

  console.log(
    "Statistics collection:",
    COMPETITION_STATISTICS_COLLECTION
  );

  console.log(
    "Corrected statistics:",
    ACTIVE_COLLECTIONS.corrected ? "YES" : "NO"
  );

  console.log(
    "================================================"
  );

}

// ============================================================
// EXPORTS
// ============================================================

module.exports = Object.freeze({

  COLLECTION_VERSIONS,

  SUPPORTED_VERSIONS,

  DEFAULT_VERSION,

  ACTIVE_VERSION,

  ACTIVE_COLLECTIONS,

  COMPETITION_COLLECTION,

  COMPETITION_STATISTICS_COLLECTION,

  normalizeVersion,

  getCompetitionCollections,

  getCompetitionDatabaseInfo,

  isOriginalCompetitionDatabase,

  isCorrectedCompetitionDatabase,

  verifyCompetitionCollections,

  verifyCompetitionModelBindings,

  printCompetitionDatabaseInfo,

});