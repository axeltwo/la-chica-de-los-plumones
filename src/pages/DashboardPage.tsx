import { useEffect, useState } from 'react'
import { supabase } from '../integrations/supabase/client'
import { Card, CardBody } from '../components/ui/Card'
import { CardSkeleton } from '../components/ui/LoadingScreen'
import { formatCurrency, formatDate } from '../utils/formatters'
import { Package, DollarSign, ShoppingCart, AlertTriangle, BarChart3 } from 'lucide-react'
import { Button } from '../components/ui/Button'

interface DashboardStats {
  today_sales: number
  month_sales: number
  today_profit: number
  month_profit: number
  products_count: number
  low_stock_count: number
  total_stock: number
  recent_sales: Array<{
    id: string
    sale_number: string
    customer_name: string | null
    total: number
    created_at: string
    payment_method: string
  }>
}

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchStats = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase.rpc('get_dashboard_stats')
      if (error) throw error
      setStats(data as unknown as DashboardStats)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar el dashboard')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  const statCards = [
    {
      title: 'Ventas de hoy',
      value: stats?.today_sales ?? 0,
      icon: ShoppingCart,
      color: 'fucsia' as const,
      change: stats ? `+${formatCurrency(stats.today_profit)} ganancia` : '',
    },
    {
      title: 'Ventas del mes',
      value: stats?.month_sales ?? 0,
      icon: DollarSign,
      color: 'naranja' as const,
      change: stats ? `+${formatCurrency(stats.month_profit)} ganancia` : '',
    },
    {
      title: 'Productos registrados',
      value: stats?.products_count ?? 0,
      icon: Package,
      color: 'rosa' as const,
      change: stats?.low_stock_count ? `${stats.low_stock_count} con stock bajo` : '',
      changeVariant: stats?.low_stock_count && stats.low_stock_count > 0 ? 'warning' as const : 'positive' as const,
    },
    {
      title: 'Unidades en stock',
      value: stats?.total_stock ?? 0,
      icon: BarChart3,
      color: 'amarillo' as const,
      change: stats?.low_stock_count && stats.low_stock_count > 0 ? `⚠ ${stats.low_stock_count} alertas` : 'Todo OK',
      changeVariant: stats?.low_stock_count && stats.low_stock_count > 0 ? 'negative' as const : 'positive' as const,
    },
  ]

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Resumen del estado de tu negocio</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
        <Card className="skeleton-card h-96" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Error al cargar el dashboard</h2>
        <p className="text-rosa-500 mb-4">{error}</p>
        <Button variant="primary" onClick={fetchStats}>Reintentar</Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Resumen del estado de tu negocio</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      {/* Recent Sales & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Últimas ventas */}
        <Card>
          <CardBody className="p-0">
            <div className="card-header">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-fucsia" />
                Últimas ventas
              </h3>
            </div>
            <div className="p-4">
              {stats?.recent_sales.length === 0 ? (
                <div className="text-center py-8 text-rosa-500">
                  <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No hay ventas recientes</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {stats?.recent_sales.slice(0, 5).map((sale) => (
                    <div key={sale.id} className="flex items-center justify-between py-2 border-b border-rosa-100 last:border-0">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-fucsia-100 flex items-center justify-center">
                          <ShoppingCart className="w-5 h-5 text-fucsia" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{sale.sale_number}</p>
                          <p className="text-sm text-rosa-500">{sale.customer_name || 'Cliente general'} • {formatDate(sale.created_at)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">{formatCurrency(sale.total)}</p>
                        <p className="text-xs text-rosa-500">{sale.payment_method}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Alertas de stock bajo */}
        <Card className="lg:col-span-2">
          <CardBody className="p-0">
            <div className="card-header">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amarillo-500" />
                Alertas de stock
              </h3>
            </div>
            <div className="p-4">
              {stats && stats.low_stock_count > 0 ? (
                <div className="space-y-3">
                  <p className="text-sm text-gray-600">Hay {stats.low_stock_count} productos con stock bajo. Ve a la sección de <a href="/productos" className="text-fucsia-600 hover:underline font-medium">Productos</a> para verlos.</p>
                  <Button variant="outline" size="sm" className="w-full" onClick={() => window.location.href = '/productos'}>
                    Ver productos con stock bajo
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8 text-rosa-500">
                  <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <p className="font-medium text-green-700">Todo OK</p>
                  <p className="text-sm text-rosa-500">No hay productos con stock bajo</p>
                </div>
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Gráfico de ventas semanal - placeholder */}
      <Card>
        <CardBody className="p-0">
          <div className="card-header">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-fucsia" />
              Ventas de la semana
            </h3>
          </div>
          <div className="p-6 h-80">
            <div className="text-center text-rosa-500 h-full flex items-center justify-center">
              <p>Gráfico de ventas semanal - <a href="/estadisticas" className="text-fucsia-600 hover:underline">Ver en Estadísticas</a></p>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}

function StatCard({ title, value, icon: Icon, color, change, changeVariant = 'positive' }: {
  title: string
  value: number
  icon: React.ComponentType<{ className?: string }>
  color: 'fucsia' | 'naranja' | 'rosa' | 'amarillo' | 'green'
  change?: string
  changeVariant?: 'positive' | 'negative' | 'warning'
}) {
  const colorClasses = {
    fucsia: 'bg-fucsia-100 text-fucsia-700',
    naranja: 'bg-naranja-100 text-naranja-700',
    rosa: 'bg-rosa-100 text-rosa-700',
    amarillo: 'bg-amarillo-100 text-amarillo-700',
    green: 'bg-green-100 text-green-700',
  }

  const changeColor = {
    positive: 'text-green-600',
    negative: 'text-red-600',
    warning: 'text-amarillo-700',
  }

  return (
    <Card>
      <CardBody className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-500 mb-1">{title}</p>
            <p className="stat-value text-3xl font-bold text-gray-900">{formatCurrency(value)}</p>
            {change && (
              <p className={`stat-change ${changeColor[changeVariant]} mt-2`}>
                {change}
              </p>
            )}
          </div>
          <div className={`p-3 rounded-xl ${colorClasses[color]}`}>
            <Icon className="w-6 h-6" aria-hidden="true" />
          </div>
        </div>
      </CardBody>
    </Card>
  )
}