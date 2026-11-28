export default function LoadingSpinner({ fullScreen }) {
  return (
    <div className={`flex items-center justify-center ${fullScreen ? 'min-h-screen' : 'py-10'}`}>
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/10 border-t-emerald-500" />
    </div>
  );
}
