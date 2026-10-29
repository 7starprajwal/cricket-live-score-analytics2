import { AlertCircle, RefreshCw } from "lucide-react";

const ErrorState = ({
  message = "Something went wrong.",
  onRetry,
}) => {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
        <AlertCircle size={24} />
      </div>

      <h3 className="mt-4 text-base font-bold text-red-800">
        Unable to load data
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-red-600">
        {message}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
        >
          <RefreshCw size={16} />
          Try again
        </button>
      )}
    </div>
  );
};

export default ErrorState;