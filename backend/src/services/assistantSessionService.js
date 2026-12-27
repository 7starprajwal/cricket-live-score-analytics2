"use strict";

// ============================================================
// CRICKET AI SESSION MANAGEMENT
// FILE 5E.4B
// ============================================================

const {
  createConversation
} = require("./assistantConversationService");

// ============================================================
// CREATE INDEPENDENT SESSION STORE
// ============================================================

function createSessionStore({

  ttlMs = 30 * 60 * 1000,

  limit = 500,

  maxPending = 8,

  now = Date.now,

  factory = createConversation

} = {}) {

  const sessions = new Map();

  // ==========================================================
  // REMOVE EXPIRED INACTIVE SESSIONS
  // ==========================================================

  function sweep() {

    const time = now();

    for (const [key, session] of sessions) {

      if (

        !session.pending &&

        time - session.last >= ttlMs

      ) {

        sessions.delete(key);

      }

    }

  }

  // ==========================================================
  // PROCESS A QUESTION
  // ==========================================================

  // The controller must supply a verified server-side owner.
  // Never accept an arbitrary owner ID from the request body.

  async function answer(owner, chatId, question) {

    // --------------------------------------------------------
    // Validate session identity
    // --------------------------------------------------------

    for (const id of [owner, chatId]) {

      if (

        typeof id !== "string" ||

        !id.trim() ||

        id.length > 128

      ) {

        throw Object.assign(

          new Error("Invalid session identity"),

          { status: 400 }

        );

      }

    }

    // --------------------------------------------------------
    // Validate incoming question
    // --------------------------------------------------------

    if (

      typeof question !== "string" ||

      !question.trim() ||

      question.length > 500

    ) {

      throw Object.assign(

        new Error("Invalid question"),

        { status: 400 }

      );

    }

    // --------------------------------------------------------
    // Remove expired sessions
    // --------------------------------------------------------

    sweep();

    // --------------------------------------------------------
    // Independent user and chat key
    // --------------------------------------------------------

    const key = JSON.stringify([
      owner,
      chatId
    ]);

    let session = sessions.get(key);

    // --------------------------------------------------------
    // Create conversation when required
    // --------------------------------------------------------

    if (!session) {

      if (sessions.size >= limit) {

        throw Object.assign(

          new Error("Chat capacity reached"),

          { status: 503 }

        );

      }

      session = {

        chat: factory(),

        pending: 0,

        last: now(),

        tail: Promise.resolve()

      };

      sessions.set(
        key,
        session
      );

    }

    // --------------------------------------------------------
    // Prevent excessive pending requests
    // --------------------------------------------------------

    if (session.pending >= maxPending) {

      throw Object.assign(

        new Error("Chat queue full"),

        { status: 429 }

      );

    }

    session.pending++;

    // --------------------------------------------------------
    // Sequential conversation processing
    // --------------------------------------------------------

    const task = session.tail.then(async () => {

      try {

        return await session.chat.answer(
          question
        );

      } catch (error) {

        session.chat.reset();

        throw error;

      } finally {

        session.last = now();

        session.pending--;

      }

    });

    // Keep the queue usable after a failed request.

    session.tail = task.then(

      () => {},

      () => {}

    );

    return task;

  }

  // ==========================================================
  // PUBLIC METHODS
  // ==========================================================

  return {

    answer,

    sweep

  };

}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {

  createSessionStore

};
