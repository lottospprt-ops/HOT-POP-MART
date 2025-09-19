export function LoadingCard() {
  return (
    <div className="bg-white rounded-lg overflow-hidden shadow-sm animate-pulse">
      <div className="aspect-square bg-gray-200 shimmer"></div>
      <div className="p-3">
        <div className="h-4 bg-gray-200 rounded mb-2 shimmer"></div>
        <div className="h-6 bg-gray-200 rounded mb-2 shimmer"></div>
        <div className="h-3 bg-gray-200 rounded mb-1 shimmer"></div>
        <div className="h-3 bg-gray-200 rounded w-2/3 shimmer"></div>
      </div>
    </div>
  );
}