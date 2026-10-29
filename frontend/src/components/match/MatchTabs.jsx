import { NavLink } from "react-router-dom";

const MatchTabs = ({ matchId }) => {
  const tabs = [
    {
      label: "Summary",
      path: `/matches/${matchId}`,
    },
    {
      label: "Scorecard",
      path: `/matches/${matchId}/scorecard`,
    },
    {
      label: "Commentary",
      path: `/matches/${matchId}/commentary`,
    },
  ];

  return (
    <div className="overflow-x-auto border-b border-slate-200">
      <nav className="flex min-w-max gap-1">
        {tabs.map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.path}
            end={tab.label === "Summary"}
            className={({ isActive }) =>
              `border-b-2 px-4 py-3 text-sm font-semibold transition ${
                isActive
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900"
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default MatchTabs;