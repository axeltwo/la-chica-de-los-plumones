import { useEffect, useState } from 'react'
import { supabase } from '../integrations/supabase/client'
import { Card, CardBody } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { formatCurrency, formatDate } from '../utils/formatters'
import { Download, Calendar, BarChart3, TrendingUp, Package, DollarSign, Users } from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, PieChart, Pie, Cell
} from 'recharts'
import { toast } from 'sonner'

interface DailySale {
  date: string
  sales_count: number
  total_sales: number
  total_profit: number
  items_sold: number
}

interface TopProduct {
  product_id: string
  product_name: string
  product_sku: string
  total_quantity: number
  total_revenue: number
  total_profit: number
}

interface SalesReport {
  daily: DailySale[]
  by_payment_method: Array<{ payment_method: string; count: number; total: number }>
  by_user: Array<{ user_name: string; count: number; total: number }>
}

export function StatisticsPage() {
  const [startDate, setStartDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() - 30)
    return d.toISOString().split('T')[0]
  })
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(true)
  const [dailyData, setDailyData] = useState<DailySale[]>([])
  const [topProducts, setTopProducts] = useState<TopProduct[]>([])
  const [paymentData, setPaymentData] = useState<SalesReport['by_payment_method']>([])
  const [userData, setUserData] = useState<SalesReport['by_user']>([])
  const [summary, setSummary] = useState({
    totalSales: 0,
    totalProfit: 0,
    totalOrders: 0,
    avgOrderValue: 0,
  })

  const fetchStats = async () => {
    try {
      setLoading(true)
      const [{ data: reportData }, { data: topData }] = await Promise.all([
        supabase.rpc('get_sales_report', { p_start_date: startDate, p_end_date: endDate }),
        supabase.rpc('get_top_products', { p_start_date: startDate, p_end_date: endDate, p_limit: 10 }),
      ])

      if (reportData) {
        const report = reportData as unknown as SalesReport
        setDailyData(report.daily || [])
        setPaymentData(report.by_payment_method || [])
        setUserData(report.by_user || [])

        const totalSales = report.daily?.reduce((sum, d) => sum + d.total_sales, 0) || 0
        const totalProfit = report.daily?.reduce((sum, d) => sum + d.total_profit, 0) || 0
        const totalOrders = report.daily?.reduce((sum, d) => sum + d.sales_count, 0) || 0
        setSummary({
          totalSales,
          totalProfit,
          totalOrders,
          avgOrderValue: totalOrders > 0 ? totalSales / totalOrders : 0,
        })
      }
      if (topData) setTopProducts(topData as unknown as TopProduct[])
    } catch (error) {
      toast.error('Error al cargar estadísticas')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [startDate, endDate])

  const exportCSV = () => {
    const headers = ['Fecha', 'Ventas', 'Total', 'Ganancia', 'Items']
    const rows = dailyData.map(d => [formatDate(d.date), d.sales_count, d.total_sales, d.total_profit, d.items_sold])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `ventas_${startDate}_a_${endDate}.csv`
    link.click()
  }

  const COLORS = ['#D41491', '#F07816', '#F5B82E', '#F4A2B9', '#8B5CF6', '#06B6D4', '#10B981', '#F97316']

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="page-header"><h1 className="page-title">Estadísticas</h1><p className="page-subtitle">Reportes de ventas y rendimiento</p></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card p-6 animate-pulse"><div className="h-8 w-1/3 bg-rosa-100 rounded mb-4"></div><div className="h-12 w-1/2 bg-rosa-100 rounded"></div></div>)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 2 }).map((_, i) => <Card key={i} className="h-80 animate-pulse" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Estadísticas</h1>
          <p className="page-subtitle">Reportes de ventas, productos y rendimiento</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={exportCSV}><Download className="w-4 h-4" /> Exportar CSV</Button>
        </div>
      </div>

      {/* Date Range */}
      <Card>
        <CardBody className="p-4">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="flex items-center gap-2"><Calendar className="w-5 h-5 text-rosa-500" /><span className="text-sm text-gray-500">Desde</span></div>
            <Input type="date" value={startDate} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setStartDate(e.target.value)} className="w-40" />
            <div className="flex items-center gap-2"><Calendar className="w-5 h-5 text-rosa-500" /><span className="text-sm text-gray-500">Hasta</span></div>
            <Input type="date" value={endDate} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEndDate(e.target.value)} className="w-40" />
            <div className="flex-1" />
            <span className="text-sm text-rosa-600">{dailyData.length} días de datos</span>
          </div>
        </CardBody>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Ventas totales" value={formatCurrency(summary.totalSales)} icon={<DollarSign />} color="fucsia" />
        <StatCard title="Ganancia estimada" value={formatCurrency(summary.totalProfit)} icon={<TrendingUp />} color="green" />
        <StatCard title="Órdenes" value={summary.totalOrders.toLocaleString()} icon={<Package />} color="naranja" />
        <StatCard title="Ticket promedio" value={formatCurrency(summary.avgOrderValue)} icon={<Users />} color="rosa" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ventas diarias */}
        <Card>
          <CardBody>
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-fucsia" /> Ventas diarias</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData.reverse()}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D41491" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#D41491" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#FFF0CC" />
                  <XAxis dataKey="date" tickFormatter={(v) => formatDate(v, { day: '2-digit', month: 'short' })} tick={{ fill: '#6B7280', fontSize: 11 }} />
                  <YAxis tickFormatter={(v) => formatCurrency(v).replace('$', '')} tick={{ fill: '#6B7280', fontSize: 11 }} />
                  <Tooltip
                    formatter={(value: number) => [formatCurrency(value), '']}
                    labelFormatter={(v) => formatDate(v)}
                    contentStyle={{ backgroundColor: 'white', border: '1px solid #F4A2B9', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}
                  />
                  <Legend />
                  <Area type="monotone" dataKey="total_sales" name="Ventas" stroke="#D41491" fillOpacity={1} fill="url(#colorSales)" />
                  <Area type="monotone" dataKey="total_profit" name="Ganancia" stroke="#10B981" fillOpacity={1} fill="url(#colorProfit)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        {/* Top Products */}
        <Card>
          <CardBody>
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Package className="w-5 h-5 text-naranja" /> Top 10 productos</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProducts.slice().reverse()} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#FFF0CC" />
                  <XAxis type="number" tickFormatter={(v) => formatCurrency(v).replace('$', '')} tick={{ fill: '#6B7280', fontSize: 11 }} />
                  <YAxis type="category" dataKey="product_name" width={120} tick={{ fill: '#6B7280', fontSize: 11 }} />
                  <Tooltip formatter={(value: number) => [formatCurrency(value), '']} contentStyle={{ backgroundColor: 'white', border: '1px solid #F4A2B9', borderRadius: '12px' }} />
                  <Bar dataKey="total_quantity" name="Cant. vendida" fill="#F07816" radius={[0, 4, 4, 0]} >
                    {topProducts.slice().reverse().map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        {/* Payment Methods */}
        <Card>
          <CardBody>
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><DollarSign className="w-5 h-5 text-amarillo-500" /> Por método de pago</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentData}
                    cx="50%" cy="50%" innerRadius={60} outerRadius={100}
                    dataKey="total" nameKey="payment_method"
                    label={({ payment_method, total, percent }) => `${payment_method}: ${formatCurrency(total)} (${(percent * 100).toFixed(1)}%)`}
                    labelLine={false}
                  >
                    {paymentData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(value: number) => [formatCurrency(value), '']} contentStyle={{ backgroundColor: 'white', border: '1px solid #F4A2B9', borderRadius: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        {/* Sales by User */}
        <Card>
          <CardBody>
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Users className="w-5 h-5 text-fucsia" /> Por vendedor</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={userData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#FFF0CC" />
                  <XAxis type="number" tickFormatter={(v) => formatCurrency(v).replace('$', '')} tick={{ fill: '#6B7280', fontSize: 11 }} />
                  <YAxis type="category" dataKey="user_name" width={100} tick={{ fill: '#6B7280', fontSize: 11 }} />
                  <Tooltip formatter={(value: number) => [formatCurrency(value), '']} contentStyle={{ backgroundColor: 'white', border: '1px solid #F4A2B9', borderRadius: '12px' }} />
                  <Bar dataKey="total" name="Total" fill="#D41491" radius={[0, 4, 4, 0]} >
                    {userData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Top Products Table */}
      <Card>
        <CardBody>
          <h3 className="font-semibold text-gray-900 mb-4">Detalle de productos más vendidos</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-rosa-100">
                  <th className="text-left py-2 px-3 font-medium text-gray-600">Producto</th>
                  <th className="text-right py-2 px-3 font-medium text-gray-600">Cant.</th>
                  <th className="text-right py-2 px-3 font-medium text-gray-600">Ingresos</th>
                  <th className="text-right py-2 px-3 font-medium text-gray-600">Ganancia</th>
                  <th className="text-right py-2 px-3 font-medium text-gray-600">Margen</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((p, _i) => (
                  <tr key={p.product_id} className="border-b border-rosa-50 hover:bg-crema-50">
                    <td className="py-3 px-3"><p className="font-medium">{p.product_name}</p><p className="text-xs text-rosa-500">{p.product_sku}</p></td>
                    <td className="py-3 px-3 text-right font-medium">{p.total_quantity}</td>
                    <td className="py-3 px-3 text-right">{formatCurrency(p.total_revenue)}</td>
                    <td className="py-3 px-3 text-right text-green-600">{formatCurrency(p.total_profit)}</td>
                    <td className="py-3 px-3 text-right">{p.total_revenue > 0 ? ((p.total_profit / p.total_revenue) * 100).toFixed(1) + '%' : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </div>
  )
}

function StatCard({ title, value, icon: Icon, color }: { title: string; value: string; icon: React.ReactNode; color: string }) {
  const colorMap: Record<string, string> = {
    fucsia: 'bg-fucsia-100 text-fucsia-700',
    green: 'bg-green-100 text-green-700',
    naranja: 'bg-naranja-100 text-naranja-700',
    rosa: 'bg-rosa-100 text-rosa-700',
  }
  return (
    <Card>
      <CardBody className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-500 mb-1">{title}</p>
            <p className="text-3xl font-bold text-gray-900">{value}</p>
          </div>
          <div className={`p-3 rounded-xl ${colorMap[color] || colorMap.fucsia}`}>{Icon}</div>
        </div>
      </CardBody>
    </Card>
  )
}