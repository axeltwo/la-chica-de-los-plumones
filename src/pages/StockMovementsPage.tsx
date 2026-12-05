import { useEffect, useState } from 'react'
import { supabase } from '../integrations/supabase/client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Search, Loader2, ArrowUp, ArrowDown, RotateCcw, Minus, User, Truck, ShoppingCart } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Card, CardBody } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Table } from '../components/ui/Table'
import { Modal } from '../components/ui/Modal'
import { formatCurrency, formatDateTime } from '../utils/formatters'
import { toast } from 'sonner'

interface StockMovement {
  id: string
  product_id: string
  type: 'entry' | 'exit' | 'sale' | 'purchase' | 'return' | 'adjustment'
  quantity: number
  previous_stock: number
  new_stock: number
  unit_cost: number | null
  reference_type: string | null
  reference_id: string | null
  user_id: string | null
  notes: string | null
  created_at: string
  product_name: string
  product_sku: string
  user_name: string | null
}

interface Product {
  id: string
  sku: string
  name: string
  stock: number
}

const movementSchema = z.object({
  product_id: z.string().min(1, 'Selecciona un producto'),
  type: z.enum(['entry', 'exit', 'adjustment', 'return']),
  quantity: z.number().min(1, 'Cantidad debe ser mayor a 0'),
  unit_cost: z.number().min(0).optional().nullable(),
  notes: z.string().optional(),
})

type MovementForm = z.infer<typeof movementSchema>

const typeLabels: Record<StockMovement['type'], string> = {
  entry: 'Entrada',
  exit: 'Salida',
  sale: 'Venta',
  purchase: 'Compra',
  return: 'Devolución',
  adjustment: 'Ajuste',
}

const typeIcons: Record<StockMovement['type'], React.ComponentType<{ className?: string }>> = {
  entry: ArrowDown,
  exit: ArrowUp,
  sale: ShoppingCart,
  purchase: Truck,
  return: RotateCcw,
  adjustment: Minus,
}

const typeColors: Record<StockMovement['type'], string> = {
  entry: 'success',
  exit: 'danger',
  sale: 'primary',
  purchase: 'naranja',
  return: 'rosa',
  adjustment: 'warning',
}

export function StockMovementsPage() {
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(20)
  const [typeFilter, setTypeFilter] = useState<'all' | StockMovement['type']>('all')
  const [productFilter, setProductFilter] = useState<string>('')
  const [search, setSearch] = useState('')

  const form = useForm<MovementForm>({
    resolver: zodResolver(movementSchema),
    defaultValues: {
      product_id: '',
      type: 'adjustment',
      quantity: 1,
      unit_cost: null,
      notes: '',
    },
  })

  const fetchData = async () => {
    try {
      setLoading(true)
      const [{ data: movementsData }, { data: productsData }] = await Promise.all([
        supabase
          .from('stock_movements')
          .select(`
            *,
            products!inner(name, sku),
            profiles!inner(full_name)
          `)
          .order('created_at', { ascending: false })
          .range((currentPage - 1) * pageSize, currentPage * pageSize - 1),
        supabase
          .from('products')
          .select('id, sku, name, stock')
          .eq('is_active', true)
          .eq('track_stock', true)
          .order('name'),
      ])
      if (movementsData) {
        setMovements(movementsData.map(m => ({
          ...m,
          product_name: (m.products as any)?.name,
          product_sku: (m.products as any)?.sku,
          user_name: (m.profiles as any)?.full_name,
        })))
      }
      if (productsData) setProducts(productsData)
    } catch (error) {
      toast.error('Error al cargar movimientos')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [currentPage])

  const filteredMovements = movements.filter(m => {
    if (typeFilter !== 'all' && m.type !== typeFilter) return false
    if (productFilter && m.product_id !== productFilter) return false
    if (search && !m.product_name.toLowerCase().includes(search.toLowerCase()) && !m.product_sku.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const onSubmit = async (data: MovementForm) => {
    try {
      const product = products.find(p => p.id === data.product_id)
      if (!product) throw new Error('Producto no encontrado')

      const { data: userData } = await supabase.auth.getUser()
      const userId = userData.user?.id ?? ''

      const { error } = await supabase.rpc('adjust_stock', {
        p_product_id: data.product_id,
        p_quantity: data.type === 'exit' ? -data.quantity : data.quantity,
        p_type: data.type,
        p_user_id: userId,
        p_notes: data.notes || null,
        p_unit_cost: data.unit_cost || null,
        p_reference_type: 'manual',
        p_reference_id: null,
      })

      if (error) throw error

      toast.success('Movimiento registrado y stock actualizado')
      setModalOpen(false)
      fetchData()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al registrar movimiento')
      console.error(error)
    }
  }

  const columns = [
    { key: 'created_at', header: 'Fecha', sortable: true, render: (m: StockMovement) => formatDateTime(m.created_at) },
    { key: 'product', header: 'Producto', render: (m: StockMovement) => <div><p className="font-medium">{m.product_name}</p><p className="text-xs text-rosa-500">{m.product_sku}</p></div> },
    {
      key: 'type',
      header: 'Tipo',
      render: (m: StockMovement) => {
        const Icon = typeIcons[m.type]
        return <Badge variant={typeColors[m.type] as any}><Icon className="w-3 h-3" /> {typeLabels[m.type]}</Badge>
      }
    },
    { key: 'quantity', header: 'Cantidad', render: (m: StockMovement) => <span className={m.quantity > 0 ? 'text-green-600' : 'text-red-600'}>{m.quantity > 0 ? '+' : ''}{m.quantity}</span> },
    { key: 'previous_stock', header: 'Stock anterior' },
    { key: 'new_stock', header: 'Stock nuevo', render: (m: StockMovement) => <span className="font-medium">{m.new_stock}</span> },
    { key: 'unit_cost', header: 'Costo unit.', render: (m: StockMovement) => m.unit_cost ? formatCurrency(m.unit_cost) : <span className="text-rosa-400">—</span> },
    { key: 'reference_type', header: 'Referencia', render: (m: StockMovement) => m.reference_type ? `${m.reference_type} #${m.reference_id?.slice(0, 8)}` : <span className="text-rosa-400">Manual</span> },
    { key: 'user_name', header: 'Usuario', render: (m: StockMovement) => m.user_name ? <span className="flex items-center gap-1"><User className="w-3 h-3" />{m.user_name}</span> : <span className="text-rosa-400">Sistema</span> },
    { key: 'notes', header: 'Notas', render: (m: StockMovement) => m.notes || <span className="text-rosa-400">—</span> },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Movimientos de Stock</h1>
          <p className="page-subtitle">Historial completo de entradas, salidas y ajustes de inventario</p>
        </div>
        <Button variant="primary" onClick={() => { form.reset({ product_id: '', type: 'adjustment', quantity: 1, unit_cost: null, notes: '' }); setModalOpen(true); }}><Plus className="w-4 h-4" /> Nuevo movimiento</Button>
      </div>

      <Card>
        <CardBody className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Input placeholder="Buscar producto..." value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="w-5 h-5" />} />
            <Select placeholder="Todos los tipos" options={[{ value: 'all', label: 'Todos' }, ...Object.entries(typeLabels).map(([value, label]) => ({ value, label }))]} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as any)} />
            <Select placeholder="Todos los productos" options={[{ value: '', label: 'Todos' }, ...products.map(p => ({ value: p.id, label: `${p.name} (${p.sku})` }))]} value={productFilter} onChange={(e) => setProductFilter(e.target.value)} />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          {loading ? (
            <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin text-fucsia mx-auto" /></div>
          ) : (
            <>
              <Table
                data={filteredMovements}
                columns={columns}
                keyExtractor={(m) => m.id}
                emptyMessage="No hay movimientos registrados"
                loading={loading}
              />
              <div className="px-6 py-4 border-t border-rosa-100 flex items-center justify-center gap-2">
                <Button variant="secondary" size="sm" onClick={() => setCurrentPage(p => p - 1)} disabled={currentPage === 1}>Anterior</Button>
                <span className="text-sm text-rosa-600">Página {currentPage}</span>
                <Button variant="secondary" size="sm" onClick={() => setCurrentPage(p => p + 1)}>Siguiente</Button>
              </div>
            </>
          )}
        </CardBody>
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Nuevo movimiento de stock" size="md">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <Select label="Producto *" options={[{ value: '', label: 'Seleccionar...' }, ...products.map(p => ({ value: p.id, label: `${p.name} (${p.sku}) - Stock: ${p.stock}` }))]} {...form.register('product_id')} error={form.formState.errors.product_id?.message} />
          <Select label="Tipo *" options={Object.entries(typeLabels).map(([value, label]) => ({ value, label }))} {...form.register('type')} />
          <div className="grid grid-cols-2 gap-4">
            <Input {...form.register('quantity', { valueAsNumber: true })} type="number" label="Cantidad *" min="1" error={form.formState.errors.quantity?.message} />
            <Input {...form.register('unit_cost', { valueAsNumber: true })} type="number" label="Costo unitario (opcional)" step="0.01" min="0" placeholder="0.00" />
          </div>
          <Textarea {...form.register('notes')} label="Notas" rows={3} placeholder="Motivo del ajuste..." />
          <div className="flex justify-end gap-3 pt-4 border-t border-rosa-100">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="primary">Registrar</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}