const Loader = ({
  size = "md",
  text = "Loading...",
  fullScreen = false,
}) => {
  const sizes = {
    sm: "h-4 w-4 border-2",
    md: "h-7 w-7 border-3",
    lg: "h-10 w-10 border-4",
  };

  const content = (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`animate-spin rounded-full border-slate-200 border-t-emerald-600 ${sizes[size]}`}
      />

      {text && (
        <p className="text-sm font-medium text-slate-500">
          {text}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        {content}
      </div>
    );
  }

  return content;
};

export default Loader;