import { useCallback, useState } from "react";
import {
  getPlayer,
  getPlayerStats,
  getTopPlayers,
  comparePlayers,
} from "../services/playerService";

const usePlayers = () => {
  const [players, setPlayers] = useState([]);
  const [player, setPlayer] = useState(null);
  const [comparison, setComparison] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchTopPlayers = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setError(null);

      const response = await getTopPlayers(params);

      const playerData =
        response?.data?.players ||
        response?.data ||
        [];

      setPlayers(
        Array.isArray(playerData) ? playerData : []
      );

      return response;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load players"
      );

      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPlayer = useCallback(async (playerId) => {
    try {
      setLoading(true);
      setError(null);

      const response = await getPlayer(playerId);

      setPlayer(
        response?.data?.player ||
          response?.data ||
          response?.player ||
          null
      );

      return response;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load player"
      );

      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPlayerStats = useCallback(async (playerId) => {
    try {
      setLoading(true);
      setError(null);

      const response = await getPlayerStats(playerId);

      return response;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load player statistics"
      );

      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const compare = useCallback(async (playerIds) => {
    try {
      setLoading(true);
      setError(null);

      const response = await comparePlayers(playerIds);

      const comparisonData =
        response?.data?.players ||
        response?.data ||
        [];

      setComparison(
        Array.isArray(comparisonData)
          ? comparisonData
          : []
      );

      return response;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to compare players"
      );

      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    players,
    player,
    comparison,
    loading,
    error,
    fetchTopPlayers,
    fetchPlayer,
    fetchPlayerStats,
    compare,
  };
};

export default usePlayers;