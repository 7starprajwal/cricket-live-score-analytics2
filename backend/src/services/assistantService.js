
"use strict";

const axios = require("axios");

const SYSTEM = `
You are the AI cricket analyst for a cricket analytics application.

Rules:
- Answer in the requested language.
- Use the supplied JSON context for match-specific facts.
- Never invent scores, wickets, overs, dismissals, fours, sixes, or player statistics.
- Answer the user's actual question directly.
- State current runs and balls faced when available.
- If a batter is dismissed, explain that they cannot score more in that innings.
- Make predictions only when sufficient information is available.
- Predictions are estimates, not guaranteed results or official ML predictions.
- Clearly warn that cached match data might be outdated.
- Never claim to watch or hear the match directly.
- Explain general cricket concepts using general knowledge.
- Keep answers concise and suitable for reading aloud.
`;

const LANGUAGES = {
  en: "English",
  kn: "Kannada",
  te: "Telugu",
  hi: "Hindi",
  ta: "Tamil",
  ml: "Malayalam",
  bn: "Bengali",
  mr: "Marathi",
  gu: "Gujarati",
  pa: "Punjabi",
};

function detectRequestedLanguage(question, history = [], requestedLanguage) {
  if (requestedLanguage && LANGUAGES[requestedLanguage]) {
    return LANGUAGES[requestedLanguage];
  }

  const text = [
    ...(Array.isArray(history) ? history.slice(-4) : [])
      .map((item) => item?.content || ""),
    question || "",
  ].join(" ").toLowerCase();

  const rules = [
    ["Kannada", /\bkannada\b|ಕನ್ನಡ/],
    ["Telugu", /\btelugu\b|తెలుగు/],
    ["Hindi", /\bhindi\b|हिंदी/],
    ["Tamil", /\btamil\b|தமிழ்/],
    ["Malayalam", /\bmalayalam\b|മലയാളം/],
    ["Bengali", /\bbengali\b|\bbangla\b|বাংলা/],
    ["Marathi", /\bmarathi\b|मराठी/],
    ["Gujarati", /\bgujarati\b|ગુજરાતી/],
    ["Punjabi", /\bpunjabi\b|ਪੰਜਾਬੀ/],
    ["English", /\benglish\b/],
  ];

  let selected = null;
  let latestIndex = -1;

  for (const [language, pattern] of rules) {
    for (const match of text.matchAll(
      new RegExp(pattern.source, "giu")
    )) {
      if (match.index > latestIndex) {
        latestIndex = match.index;
        selected = language;
      }
    }
  }

  if (!selected) {
    const scripts = [
      ["Kannada", /[\u0C80-\u0CFF]/],
      ["Hindi", /[\u0900-\u097F]/],
      ["Tamil", /[\u0B80-\u0BFF]/],
      ["Telugu", /[\u0C00-\u0C7F]/],
      ["Malayalam", /[\u0D00-\u0D7F]/],
      ["Bengali", /[\u0980-\u09FF]/],
      ["Gujarati", /[\u0A80-\u0AFF]/],
      ["Punjabi", /[\u0A00-\u0A7F]/],
    ];

    for (const [language, pattern] of scripts) {
      if (pattern.test(question || "")) return language;
    }
  }

  return selected || "English";
}

function getBatters(context) {
  const match = context?.match;
  if (!match) return [];

  if (Array.isArray(match.batting) && match.batting.length) {
    return match.batting;
  }

  return (match.innings || []).flatMap((innings) =>
    (innings.batting || []).map((batter) => ({
      ...batter,
      innings: innings.label,
    }))
  );
}

function normalizeName(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function findBatter(question, batters) {
  const q = normalizeName(question);

  return batters
    .filter((batter) => {
      const name = normalizeName(batter.name);
      return name && q.includes(name);
    })
    .sort(
      (a, b) =>
        normalizeName(b.name).length -
        normalizeName(a.name).length
    )[0] || null;
}

function numeric(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function translateFact(text, language) {
  // Keep verified numbers unchanged. These translations cover
  // common scorecard labels; Gemini handles longer translations.
  const replacements = {
    Kannada: [
      [/\bnot out\b/gi, "ಔಟ್ ಆಗಿಲ್ಲ"],
      [/\bis out\b/gi, "ಔಟ್ ಆಗಿದ್ದಾರೆ"],
      [/\bruns?\b/gi, "ರನ್‌ಗಳು"],
      [/\bballs?\b/gi, "ಎಸೆತಗಳು"],
      [/\bfours?\b/gi, "ಫೋರ್‌ಗಳು"],
      [/\bsixes?\b/gi, "ಸಿಕ್ಸರ್‌ಗಳು"],
    ],
    Telugu: [
      [/\bnot out\b/gi, "నాటౌట్"],
      [/\bis out\b/gi, "అవుట్ అయ్యారు"],
      [/\bruns?\b/gi, "పరుగులు"],
      [/\bballs?\b/gi, "బంతులు"],
      [/\bfours?\b/gi, "ఫోర్లు"],
      [/\bsixes?\b/gi, "సిక్సర్లు"],
    ],
    Hindi: [
      [/\bnot out\b/gi, "नॉट आउट"],
      [/\bis out\b/gi, "आउट हैं"],
      [/\bruns?\b/gi, "रन"],
      [/\bballs?\b/gi, "गेंदें"],
      [/\bfours?\b/gi, "चौके"],
      [/\bsixes?\b/gi, "छक्के"],
    ],
  };

  let result = text;

  for (const [pattern, replacement] of replacements[language] || []) {
    result = result.replace(pattern, replacement);
  }

  return result;
}

/**
 * Answer facts directly from the scorecard when possible.
 * Returns null if the requested fact cannot be established.
 */
function directAnswer(question, context, language) {
  const match = context?.match;
  if (!match) return null;

  const batters = getBatters(context);
  const q = String(question || "").toLowerCase();
  const batter = findBatter(question, batters);

  const asksFours = /\bfours?\b|\b4s\b|boundar(y|ies)/i.test(q);
  const asksSixes = /\bsixes?\b|\b6s\b/i.test(q);
  const asksDismissal =
    /\bout\b|not out|dismiss|still batting/i.test(q);
  const asksPrediction =
    /predict|prediction|final score|finish with|how many runs.*(score|make)/i.test(q);
  const asksRuns = /\bruns?\b|\bscore\b|\bscored\b/i.test(q);
  const asksBalls = /\bballs?\b|\bdeliveries\b/i.test(q);

  const asksTotalBoundaries =
    /total.*(fours?.*sixes?|sixes?.*fours?)|how many.*(fours?.*sixes?|sixes?.*fours?)/i.test(q);

  if (asksTotalBoundaries && !batter) {
    const fours = numeric(match.totals?.fours);
    const sixes = numeric(match.totals?.sixes);

    if (fours !== null && sixes !== null) {
      return translateFact(
        `The available scorecard shows ${fours} fours and ${sixes} sixes in total. Cached data may be outdated.`,
        language
      );
    }

    // Do not report zero if the provider did not supply the figures.
    return null;
  }

  if (!batter) return null;

  const name = batter.name || "The batter";

  if (asksDismissal) {
    if (batter.status === "out") {
      return translateFact(
        `${name} is out. Dismissal: ${batter.dismissal || "the scorecard marks the batter out"}.`,
        language
      );
    }

    if (batter.status === "not out") {
      return translateFact(
        `${name} is not out according to the available scorecard.`,
        language
      );
    }

    return null;
  }

  if (asksPrediction) {
    const runs = numeric(batter.runs);
    const balls = numeric(batter.balls);

    if (runs === null || balls === null) return null;

    if (batter.status === "out") {
      return translateFact(
        `${name} has scored ${runs} runs from ${balls} balls and is already out. They cannot add more runs to this innings.`,
        language
      );
    }

    // A reliable estimate also requires innings format and remaining
    // overs. Leave that contextual estimate to Gemini.
    return null;
  }

  if (asksRuns || asksBalls || asksFours || asksSixes) {
    const parts = [];

    if (asksRuns || asksBalls) {
      if (batter.runs != null) parts.push(`${batter.runs} runs`);
      if (batter.balls != null) parts.push(`${batter.balls} balls faced`);
    }

    if (asksFours) {
      if (batter.fours != null) parts.push(`${batter.fours} fours`);
    }

    if (asksSixes) {
      if (batter.sixes != null) parts.push(`${batter.sixes} sixes`);
    }

    if (!parts.length) return null;

    const dismissal =
      batter.status === "out"
        ? `Dismissal: ${batter.dismissal || "out"}.`
        : batter.status === "not out"
          ? "The scorecard marks the batter not out."
          : "Dismissal status is not confirmed by the available data.";

    return translateFact(
      `${name}: ${parts.join(", ")}. ${dismissal} Cached data may be outdated.`,
      language
    );
  }

  return null;
}

function contextOnlyAnswer(context = {}) {
  const match = context.match;

  if (match) {
    const scores = (match.score || [])
      .map(
        (item) =>
          `${item.inning || "Innings"} ${item.r ?? "?"}/${item.w ?? "?"} in ${item.o ?? "?"} overs`
      )
      .join(". ");

    return [
      match.name || "Match data is available.",
      match.status || "",
      scores,
      match.note || "Match data may be cached.",
    ].filter(Boolean).join(" ");
  }

  return context.requestedMatch
    ? "Match information is not available in the backend cache."
    : "I could not verify that fact from the available match context.";
}

async function answer({
  question,
  history = [],
  context = {},
  language: requestedLanguage,
}) {
  const cleanQuestion = String(question || "").trim().slice(0, 500);

  if (!cleanQuestion) {
    const error = new Error("Please enter a question.");
    error.status = 400;
    throw error;
  }

  const language = detectRequestedLanguage(
    cleanQuestion,
    history,
    requestedLanguage
  );

  const factual = directAnswer(cleanQuestion, context, language);

  if (factual) {
    return {
      text: factual,
      source: "scorecard",
      language,
    };
  }

  const key = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim();

  if (!key || !model) {
    return {
      text: contextOnlyAnswer(context),
      source: "context-only",
      language,
    };
  }

  const safeHistory = Array.isArray(history)
    ? history
        .filter(
          (item) =>
            item &&
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string"
        )
        .slice(-4)
        .map((item) => ({
          role: item.role === "assistant" ? "model" : "user",
          parts: [{ text: item.content.slice(0, 800) }],
        }))
    : [];

  let contextText = "{}";

  try {
    contextText = JSON.stringify(context || {}).slice(0, 12000);
  } catch {
    // Keep safe empty context if serialization fails.
  }

  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/" +
    `${encodeURIComponent(model)}:generateContent`;

  try {
    const response = await axios.post(
      url,
      {
        systemInstruction: {
          parts: [{
            text:
              `${SYSTEM}\n` +
              `Respond in ${language}, using its normal writing system.\n` +
              `JSON CONTEXT:\n${contextText}`,
          }],
        },
        contents: [
          ...safeHistory,
          {
            role: "user",
            parts: [{ text: cleanQuestion }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 350,
        },
      },
      {
        timeout: 25000,
        headers: {
          "x-goog-api-key": key,
          "Content-Type": "application/json",
        },
      }
    );

    const text = response.data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!text) throw new Error("Gemini returned an empty response.");

    return { text, source: "gemini", language };
  } catch (error) {
    console.error("Assistant provider error:", {
      status: error.response?.status || null,
      code: error.code || null,
      message: error.response?.data?.error?.message || error.message,
    });

    // Don't fail the chat just because Gemini is temporarily busy.
    // Only report facts that can be verified from the backend context.
    return {
      text: translateFact(contextOnlyAnswer(context), language),
      source: "context-fallback",
      language,
    };
  }
}

module.exports = {
  answer,
  contextOnlyAnswer,
  detectRequestedLanguage,
  directAnswer,
};
