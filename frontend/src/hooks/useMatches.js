import { useCallback, useEffect, useState } from "react";
import {
  getCurrentMatches,
  getDatabaseMatches,
  getMatchDetails,
  getMatchScorecard,
  getMatchSquad,
} from "../services/matchService";

const useMatches = () => {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchCurrentMatches = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getCurrentMatches();

      const matchData =
        response?.data?.matches ||
        response?.data ||
        [];

      setMatches(Array.isArray(matchData) ? matchData : []);

      return response;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load matches"
      );

      setMatches([]);

      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDatabaseMatches = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setError(null);

      const response = await getDatabaseMatches(params);

      const matchData =
        response?.data?.matches ||
        response?.data ||
        [];

      setMatches(Array.isArray(matchData) ? matchData : []);

      return response;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load matches"
      );

      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMatchDetails = useCallback(async (matchId) => {
    return getMatchDetails(matchId);
  }, []);

  const fetchScorecard = useCallback(async (matchId) => {
    return getMatchScorecard(matchId);
  }, []);

  const fetchSquad = useCallback(async (matchId) => {
    return getMatchSquad(matchId);
  }, []);

  useEffect(() => {
    fetchCurrentMatches().catch(() => {});
  }, [fetchCurrentMatches]);

  return {
    matches,
    loading,
    error,
    fetchCurrentMatches,
    fetchDatabaseMatches,
    fetchMatchDetails,
    fetchScorecard,
    fetchSquad,
  };
};

export default useMatches;