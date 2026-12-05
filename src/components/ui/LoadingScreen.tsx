export function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-crema-50">
      <div className="text-center">
        <div className="w-20 h-20 mx-auto mb-6 relative">
          <div className="absolute inset-0 border-4 border-rosa-200 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-fucsia rounded-full animate-spin border-t-transparent rounded-full"></div>
          <img src="/preview.webp" alt="Logo" className="w-full h-full object-cover rounded-full" />
        </div>
        <p className="text-rosa-600 font-medium">Cargando...</p>
      </div>
    </div>
  )
}

export function PageLoader() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="w-8 h-8 border-3 border-fucsia border-t-transparent rounded-full animate-spin"></div>
    </div>
  )
}

export function CardSkeleton() {
  return (
    <div className="card p-6 space-y-4">
      <div className="h-6 w-1/3 skeleton rounded"></div>
      <div className="h-10 w-1/2 skeleton rounded"></div>
      <div className="h-4 w-full skeleton rounded"></div>
    </div>
  )
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="table-container">
      <table className="table">
        <thead>
          <tr>
            <th className="skeleton h-4 w-full"></th>
            <th className="skeleton h-4 w-full"></th>
            <th className="skeleton h-4 w-full"></th>
            <th className="skeleton h-4 w-full"></th>
            <th className="skeleton h-4 w-full"></th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i}>
              <td className="skeleton h-4 w-full"></td>
              <td className="skeleton h-4 w-full"></td>
              <td className="skeleton h-4 w-full"></td>
              <td className="skeleton h-4 w-full"></td>
              <td className="skeleton h-4 w-full"></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}