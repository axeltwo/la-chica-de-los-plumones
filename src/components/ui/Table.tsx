import { TableHTMLAttributes, ReactNode } from 'react'
import { ChevronUp, ChevronDown } from 'lucide-react'
import { Fragment } from 'react'

interface Column<T> {
  key: string
  header: string
  render?: (row: T) => ReactNode
  className?: string
  sortable?: boolean
}

interface TableProps<T> extends TableHTMLAttributes<HTMLTableElement> {
  data: T[]
  columns: Column<T>[]
  keyExtractor: (row: T) => string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  onSort?: (key: string) => void
  emptyMessage?: string
  loading?: boolean
  rowClassName?: (row: T) => string
  striped?: boolean
  hoverable?: boolean
}

export function Table<T>({
  data,
  columns,
  keyExtractor,
  sortBy,
  sortOrder,
  onSort,
  emptyMessage = 'No hay datos disponibles',
  loading = false,
  rowClassName,
  striped = true,
  hoverable = true,
  className = '',
  ...props
}: TableProps<T>) {
  return (
    <div className={`table-container ${className}`}>
      <table className="table" {...props}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} className={col.className} style={{ cursor: col.sortable ? 'pointer' : 'default' }}>
                <div className="flex items-center gap-1">
                  <span>{col.header}</span>
                  {col.sortable && onSort && (
                    <button onClick={() => onSort(col.key)} className="p-1 hover:bg-rosa-100 rounded transition-colors" aria-label={`Ordenar por ${col.header}`}>
                      {sortBy === col.key ? (sortOrder === 'asc' ? <ChevronUp className="w-4 h-4 text-fucsia" /> : <ChevronDown className="w-4 h-4 text-fucsia" />) : <ChevronUp className="w-4 h-4 text-rosa-300" />}
                    </button>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={`${hoverable ? '' : 'hover:bg-transparent'}`}>
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="py-12 text-center">
                <div className="flex items-center justify-center gap-2">
                  <div className="w-6 h-6 border-2 border-fucsia border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-rosa-600">Cargando...</span>
                </div>
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="py-12 text-center text-rosa-500">{emptyMessage}</td>
            </tr>
          ) : (
            data.map((row) => (
              <tr key={keyExtractor(row)} className={rowClassName ? rowClassName(row) : ''}>
                {columns.map((col) => (
                  <td key={col.key} className={col.className}>
                    {col.render ? col.render(row) : (row as any)[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  showPages?: number
}

export function Pagination({ currentPage, totalPages, onPageChange, showPages = 5 }: PaginationProps) {
  if (totalPages <= 1) return null

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
  const visiblePages = pages.filter(page => {
    if (page === 1 || page === totalPages) return true
    if (page >= currentPage - Math.floor(showPages / 2) && page <= currentPage + Math.floor(showPages / 2)) return true
    return false
  })

  return (
    <nav className="flex items-center justify-center gap-1 mt-4" aria-label="Paginación">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="btn btn-sm btn-secondary"
        aria-label="Página anterior"
      >
        <ChevronUp className="w-4 h-4 rotate-90" />
      </button>

      {visiblePages.map((page, index) => {
        const prevPage = visiblePages[index - 1]
        const showEllipsis = prevPage && page - prevPage > 1

        return (
          <Fragment key={page}>
            {showEllipsis && <span className="px-2 text-rosa-400">...</span>}
            <button
              onClick={() => onPageChange(page)}
              className={`btn btn-sm ${page === currentPage ? 'btn-primary' : 'btn-secondary'}`}
              aria-current={page === currentPage ? 'page' : undefined}
              aria-label={`Página ${page}`}
            >
              {page}
            </button>
          </Fragment>
        )
      })}

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="btn btn-sm btn-secondary"
        aria-label="Página siguiente"
      >
        <ChevronDown className="w-4 h-4 rotate-90" />
      </button>
    </nav>
  )
}