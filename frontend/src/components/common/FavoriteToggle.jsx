import { useState } from "react";
import { Star } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { addFavorite, removeFavorite } from "../../services/userService";
import { getAccessToken } from "../../utils/storage";

export default function FavoriteToggle({ type, id }) {
  const { user, setUser, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!user || loading || !id) return null;
  const saved = user.favorites?.[type]?.includes(id);
  async function toggle() {
    const token = getAccessToken();
    setBusy(true);
    setError("");
    try {
      const result = await (saved ? removeFavorite : addFavorite)(type, id);
      if (!token || token !== getAccessToken()) return;
      const favorites = result?.data?.favorites;
      if (!Array.isArray(favorites?.[type])) throw new Error();
      setUser(current => current && ({ ...current, favorites }));
    } catch {
      setError("Could not update favorites. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return <div>
    <button type="button" aria-pressed={Boolean(saved)} disabled={busy} onClick={toggle}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
      <Star size={16} fill={saved ? "currentColor" : "none"} />
      {busy ? "Saving…" : saved ? "Saved" : "Save"}
    </button>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </div>;
}
