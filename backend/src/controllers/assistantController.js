
"use strict";

const { buildContext } = require("../services/assistantContextService");
const { answer } = require("../services/assistantService");

const hits = new Map();

function limited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(
    (timestamp) => now - timestamp < 60000
  );

  recent.push(now);
  hits.set(ip, recent);

  return recent.length > 20;
}

function needsContext(question, matchId, playerName) {
  if (matchId || playerName) return true;

  return /\b(current score|live score|live match|scorecard|this match|this player|player statistics|player stats|career stats|playing xi|playing eleven|who is batting|who is bowling|who won the toss|venue|prediction|predict|likely to win|win probability|fours|sixes|boundaries|dismissed|out|not out|runs|balls faced)\b/i.test(
    question
  );
}

async function chat(req, res) {
  try {
    if (limited(req.ip)) {
      return res.status(429).json({
        success: false,
        message: "Too many questions. Wait a minute.",
      });
    }

    const {
      question,
      history,
      matchId,
      playerName,
      language,
    } = req.body || {};

    const q = typeof question === "string" ? question.trim() : "";

    if (!q || q.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Ask a question of up to 500 characters.",
      });
    }

    const past = (Array.isArray(history) ? history : [])
      .filter(
        (item) =>
          item &&
          ["user", "assistant"].includes(item.role) &&
          typeof item.content === "string"
      )
      .slice(-4)
      .map((item) => ({
        role: item.role,
        content: item.content.slice(0, 800),
      }));

    let context = {};

    if (needsContext(q, matchId, playerName)) {
      context = await buildContext({ matchId, playerName });
    }

    const result = await answer({
      question: q,
      history: past,
      context,
      language,
    });

    return res.status(200).json({
      success: true,
      data: {
        answer: result.text,
        source: result.source,
        language: result.language || language || "English",
        used: {
          match: Boolean(context.match),
          player: Boolean(context.player?.found),
        },
      },
    });
  } catch (error) {
    const status = error.status || 500;

    console.error("AI controller error:", {
      status,
      message: error.message,
    });

    return res.status(status).json({
      success: false,
      message:
        status === 429
          ? error.message
          : status === 400
            ? error.message
            : "The assistant could not answer. Please try again.",
    });
  }
}

module.exports = { chat };
