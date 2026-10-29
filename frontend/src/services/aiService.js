
import api from "./api";

export const sendAssistantMessage = async ({
  question,
  history = [],
  matchId,
  playerName,
  language = "en",
}) => {
  const response = await api.post("/ai/chat", {
    question,
    history,
    matchId,
    playerName,
    language,
  });

  const result = response.data;

  if (!result?.success || !result.data) {
    throw new Error(
      result?.message || "The assistant did not answer."
    );
  }

  return result.data;
};
