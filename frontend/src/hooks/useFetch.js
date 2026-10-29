import { useCallback, useEffect, useState } from "react";

const useFetch = (fetchFunction, options = {}) => {
  const {
    immediate = true,
    dependencies = [],
  } = options;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const execute = useCallback(async (...args) => {
    try {
      setLoading(true);
      setError(null);

      const result = await fetchFunction(...args);

      setData(result);

      return result;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to fetch data"
      );

      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchFunction]);

  useEffect(() => {
    if (!immediate) {
      return;
    }

    execute().catch(() => {});
  }, [execute, immediate, ...dependencies]);

  return {
    data,
    loading,
    error,
    execute,
    refetch: execute,
  };
};

export default useFetch;