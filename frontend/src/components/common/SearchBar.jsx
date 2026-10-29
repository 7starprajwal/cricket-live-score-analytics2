import { Search, X } from "lucide-react";

const SearchBar = ({
  value = "",
  onChange,
  onSubmit,
  onClear,
  placeholder = "Search cricket...",
  autoFocus = false,
}) => {
  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit?.(value);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full items-center rounded-xl border border-slate-200 bg-white px-3 shadow-sm transition focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-100"
    >
      <Search
        size={19}
        className="shrink-0 text-slate-400"
      />

      <input
        type="text"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400"
      />

      {value && (
        <button
          type="button"
          onClick={onClear}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Clear search"
        >
          <X size={16} />
        </button>
      )}

      <button
        type="submit"
        className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
      >
        Search
      </button>
    </form>
  );
};

export default SearchBar;