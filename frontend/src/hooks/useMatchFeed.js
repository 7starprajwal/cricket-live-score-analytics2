import { useCallback, useEffect, useRef, useState } from "react";
import {
  getCurrentMatches,
  getDatabaseMatches,
} from "../services/matchService";
import {
  extractMatches,
  formatAge,
  getProviderNotice,
  mergeMatches,
} from "../utils/matchUtils";

const DATABASE_REFRESH_MS = 15000;
const PROVIDER_REFRESH_MS = 60000;

/**
 * Loads stored + provider matches, keeps the last provider response so
 * provider-only matches are not lost between provider checks, and keeps
 * previously shown data when a refresh fails.
 */
export default function useMatchFeed({ autoRefresh = true } = {}) {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);

  const providerRef = useRef({
    matches: [],
    fetchedAt: null,
    payload: null,
    checkedAt: 0,
    failed: false,
  });
  const matchesRef = useRef([]);
  const busyRef = useRef(false);

  const load = useCallback(async (manual = false) => {
    if (busyRef.current) return;
    busyRef.current = true;

    if (manual) setRefreshing(true);
    setError("");

    try {
      const provider = providerRef.current;

      const checkProvider =
        manual ||
        provider.checkedAt === 0 ||
        Date.now() - provider.checkedAt >= PROVIDER_REFRESH_MS;

      const [databaseResult, providerResult] = await Promise.allSettled([
        getDatabaseMatches({ limit: 100, page: 1 }),
        checkProvider ? getCurrentMatches() : Promise.resolve(null),
      ]);

      if (checkProvider) provider.checkedAt = Date.now();

      if (
        databaseResult.status === "rejected" &&
        providerResult.status === "rejected"
      ) {
        provider.failed = true;
        throw databaseResult.reason || providerResult.reason;
      }

      if (checkProvider) {
        if (providerResult.status === "fulfilled" && providerResult.value) {
          const payload = providerResult.value?.data ?? null;
          provider.matches = extractMatches(providerResult.value);
          provider.fetchedAt = payload?.fetchedAt ?? null;
          provider.payload = payload;
          provider.failed = false;
        } else {
          provider.failed = true;
        }
      }

      const databaseMatches =
        databaseResult.status === "fulfilled"
          ? extractMatches(databaseResult.value)
          : [];

      const merged = mergeMatches(databaseMatches, provider.matches, {
        providerFetchedAt: provider.fetchedAt,
      });

      if (merged.length > 0 || matchesRef.current.length === 0) {
        matchesRef.current = merged;
        setMatches(merged);
      }

      const parts = [];

      if (provider.failed) {
        parts.push(
          provider.fetchedAt
            ? `The live provider could not be reached. Provider data shown is from ${formatAge(
                Date.now() - Date.parse(provider.fetchedAt)
              )}.`
            : "The live provider could not be reached. Showing stored matches; scores and status may be out of date."
        );
      } else {
        const providerNotice = getProviderNotice(provider.payload);
        if (providerNotice) parts.push(providerNotice);
      }

      if (databaseResult.status === "rejected") {
        parts.push("Stored matches could not be refreshed.");
      }

      setNotice(parts.join(" "));
      setUpdatedAt(new Date());
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load match data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
      busyRef.current = false;
    }
  }, []);

  useEffect(() => {
    load();

    if (!autoRefresh) return undefined;

    const id = window.setInterval(() => load(false), DATABASE_REFRESH_MS);
    return () => window.clearInterval(id);
  }, [load, autoRefresh]);

  const refresh = useCallback(() => load(true), [load]);

   return {
    matches,
    loading,
    refreshing,
    error,
    notice,
    updatedAt,
    refresh,
    feedPaused: Boolean(error || providerRef.current.failed || providerRef.current.payload?.stale ||
      providerRef.current.payload?.fallback || providerRef.current.payload?.providerUnavailable),
    providerFetchedAt: providerRef.current.fetchedAt,
  };
}