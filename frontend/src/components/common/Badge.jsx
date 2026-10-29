const Badge = ({
  children,
  variant = "default",
  size = "md",
  className = "",
}) => {
  const variants = {
    default:
      "bg-slate-100 text-slate-600",

    success:
      "bg-emerald-50 text-emerald-700",

    live:
      "bg-red-50 text-red-600",

    warning:
      "bg-amber-50 text-amber-700",

    info:
      "bg-blue-50 text-blue-700",

    purple:
      "bg-purple-50 text-purple-700",
  };

  const sizes = {
    sm: "px-2 py-0.5 text-[10px]",
    md: "px-2.5 py-1 text-xs",
    lg: "px-3 py-1.5 text-sm",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full font-semibold ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </span>
  );
};

export default Badge;