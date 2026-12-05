import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../integrations/supabase/client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Search, Minus, Plus as PlusIcon, Trash2, CreditCard, Loader2, Receipt, ArrowLeft } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Card, CardBody } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Table } from '../components/ui/Table'
import { Dropdown } from '../components/ui/Dropdown'
import { formatCurrency, formatDateTime } from '../utils/formatters'
import { toast } from 'sonner'

interface Product {
  id: string
  sku: string
  barcode: string | null
  name: string
  sale_price: number
  cost_price: number
  stock: number
  track_stock: boolean
  unit: string
}

interface CartItem {
  product: Product
  quantity: number
  discount: number
}

interface PaymentMethod {
  id: string
  name: string
  requires_reference: boolean
}

interface Sale {
  id: string
  sale_number: string
  user_id: string
  customer_name: string | null
  customer_document: string | null
  subtotal: number
  discount: number
  tax: number
  total: number
  payment_method_id: string
  payment_reference: string | null
  status: string
  notes: string | null
  created_at: string
  payment_method_name: string
}

const saleSchema = z.object({
  customer_name: z.string().optional(),
  customer_document: z.string().optional(),
  payment_method_id: z.string().min(1, 'Selecciona un método de pago'),
  payment_reference: z.string().optional(),
  discount: z.number().min(0).default(0),
  tax: z.number().min(0).default(0),
  notes: z.string().optional(),
})

type SaleForm = z.infer<typeof saleSchema>

export function SalesPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [search, setSearch] = useState('')
  const [processing, setProcessing] = useState(false)
  const [sales, setSales] = useState<Sale[]>([])
  const [salesLoading, setSalesLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(10)
  const [viewMode, setViewMode] = useState<'pos' | 'history'>('pos')

  const form = useForm<SaleForm>({
    resolver: zodResolver(saleSchema),
    defaultValues: {
      customer_name: '',
      customer_document: '',
      payment_method_id: '',
      payment_reference: '',
      discount: 0,
      tax: 0,
      notes: '',
    },
  })

  const fetchData = useCallback(async () => {
    try {
      const [{ data: productsData }, { data: methodsData }] = await Promise.all([
        supabase.from('products_with_details').select('id, sku, barcode, name, sale_price, cost_price, stock, track_stock, unit').eq('is_active', true).eq('track_stock', true).gt('stock', 0).order('name'),
        supabase.from('payment_methods').select('id, name, requires_reference').eq('is_active', true).order('sort_order'),
      ])
      if (productsData) setProducts(productsData)
      if (methodsData) setPaymentMethods(methodsData)
    } catch (error) {
      toast.error('Error al cargar datos')
      console.error(error)
    }
  }, [])

  const fetchSales = async () => {
    setSalesLoading(true)
    try {
      const { data, error } = await supabase
        .from('sales_summary')
        .select('*')
        .order('created_at', { ascending: false })
        .range((currentPage - 1) * pageSize, currentPage * pageSize - 1)
      if (error) throw error
      if (data) setSales(data as unknown as Sale[])
    } catch (error) {
      toast.error('Error al cargar ventas')
      console.error(error)
    } finally {
      setSalesLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    fetchSales()
  }, [currentPage])

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase()) ||
    (p.barcode && p.barcode.includes(search))
  )

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id)
      if (existing) {
        if (product.track_stock && existing.quantity >= product.stock) {
          toast.error('Stock insuficiente')
          return prev
        }
        return prev.map(item =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      }
      return [...prev, { product, quantity: 1, discount: 0 }]
    })
    setSearch('')
  }

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => {
      const item = prev.find(i => i.product.id === productId)
      if (!item) return prev
      const newQty = item.quantity + delta
      if (newQty <= 0) return prev.filter(i => i.product.id !== productId)
      if (item.product.track_stock && newQty > item.product.stock) {
        toast.error('Stock insuficiente')
        return prev
      }
      return prev.map(i => i.product.id === productId ? { ...i, quantity: newQty } : i)
    })
  }

  const updateDiscount = (productId: string, discount: number) => {
    setCart(prev => prev.map(i => i.product.id === productId ? { ...i, discount: Math.max(0, Math.min(discount, i.product.sale_price * i.quantity)) } : i))
  }

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(i => i.product.id !== productId))
  }

  const clearCart = () => setCart([])

  const subtotal = cart.reduce((sum, item) => sum + item.product.sale_price * item.quantity, 0)
  const totalDiscount = cart.reduce((sum, item) => sum + item.discount, 0) + (form.watch('discount') || 0)
  const tax = form.watch('tax') || 0
  const total = subtotal - totalDiscount + tax

  const onSubmit = async (data: SaleForm) => {
    if (cart.length === 0) {
      toast.error('Agrega al menos un producto')
      return
    }
    if (!data.payment_method_id) {
      toast.error('Selecciona un método de pago')
      return
    }

    setProcessing(true)
    try {
      const { data: saleNumber } = await supabase.rpc('get_next_sale_number')
      const finalSaleNumber = saleNumber ?? `VTA-${Date.now()}`
      const items = cart.map(item => ({
        product_id: item.product.id,
        quantity: item.quantity,
        unit_price: item.product.sale_price,
        discount: item.discount,
      }))

      const { data: _saleId, error } = await supabase.rpc('create_sale', {
        p_sale_number: finalSaleNumber,
        p_user_id: (await supabase.auth.getUser()).data.user?.id ?? '',
        p_customer_name: data.customer_name || null,
        p_customer_document: data.customer_document || null,
        p_items: items,
        p_payment_method_id: data.payment_method_id,
        p_payment_reference: data.payment_reference || null,
        p_discount: data.discount || 0,
        p_tax: data.tax || 0,
        p_notes: data.notes || null,
      })

      if (error) throw error

      toast.success(`Venta ${saleNumber} completada`)
      clearCart()
      form.reset({ discount: 0, tax: 0 })
      fetchData()
      fetchSales()
    } catch (error) {
      toast.error('Error al procesar la venta')
      console.error(error)
    } finally {
      setProcessing(false)
    }
  }

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && filteredProducts.length === 1) {
      addToCart(filteredProducts[0])
    }
  }

  // POS View
  const posView = (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Product Search & Cart */}
      <div className="lg:col-span-2 space-y-6">
        {/* Search */}
        <Card>
          <CardBody className="p-4">
            <div className="relative">
              <Input
                placeholder="Buscar producto por nombre, SKU o código de barras..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                leftIcon={<Search className="w-5 h-5" />}
              />
            </div>
            {search && filteredProducts.length > 0 && (
              <div className="mt-3 max-h-60 overflow-y-auto space-y-2">
                {filteredProducts.slice(0, 8).map(product => (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    className="w-full p-3 rounded-xl bg-white border border-rosa-100 hover:bg-crema-50 hover:border-fucsia-200 transition-colors text-left flex items-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-lg bg-rosa-100 flex items-center justify-center">
                      <span className="text-sm font-medium text-fucsia-700">{product.sku}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{product.name}</p>
                      <p className="text-sm text-rosa-500">{formatCurrency(product.sale_price)} • Stock: {product.stock} {product.unit}</p>
                    </div>
                    <PlusIcon className="w-5 h-5 text-rosa-400" />
                  </button>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        {/* Cart */}
        <Card>
          <CardBody className="p-0">
            <div className="card-header flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <Receipt className="w-5 h-5 text-fucsia" />
                Carrito ({cart.length})
              </h3>
              {cart.length > 0 && (
                <Button variant="ghost" size="sm" onClick={clearCart}>
                  <Trash2 className="w-4 h-4" /> Limpiar
                </Button>
              )}
            </div>
            {cart.length === 0 ? (
              <div className="p-12 text-center text-rosa-500">
                <Receipt className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Agrega productos al carrito</p>
              </div>
            ) : (
              <div className="p-4 space-y-3 max-h-[400px] overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex items-center gap-3 p-3 bg-crema-50 rounded-xl">
                    <div className="w-12 h-12 rounded-lg bg-rosa-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-medium text-fucsia-700">{item.product.sku}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{item.product.name}</p>
                      <p className="text-sm text-rosa-500">{formatCurrency(item.product.sale_price)} c/u</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => updateQuantity(item.product.id, -1)}><Minus className="w-4 h-4" /></Button>
                      <span className="w-10 text-center font-medium">{item.quantity}</span>
                      <Button variant="outline" size="sm" onClick={() => updateQuantity(item.product.id, 1)}><PlusIcon className="w-4 h-4" /></Button>
                    </div>
                    <Input
                      type="number"
                      value={item.discount}
                      onChange={(e) => updateDiscount(item.product.id, parseFloat(e.target.value) || 0)}
                      className="w-24"
                      step="0.01"
                      min="0"
                      max={item.product.sale_price * item.quantity}
                      placeholder="Desc."
                    />
                    <Button variant="ghost" size="sm" onClick={() => removeFromCart(item.product.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                    <p className="font-semibold text-gray-900 w-24 text-right">{formatCurrency(item.product.sale_price * item.quantity - item.discount)}</p>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Payment Panel */}
      <div className="space-y-6">
        <Card>
          <CardBody className="p-4 space-y-4">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-fucsia" />
              Pago
            </h3>

            <Input {...form.register('customer_name')} label="Cliente (opcional)" placeholder="Nombre del cliente" />
            <Input {...form.register('customer_document')} label="Documento (opcional)" placeholder="DNI/CUIT" />

            <Select
              label="Método de pago *"
              options={[{ value: '', label: 'Seleccionar...' }, ...paymentMethods.map(m => ({ value: m.id, label: m.name }))]}
              {...form.register('payment_method_id')}
              error={form.formState.errors.payment_method_id?.message}
            />

            {form.watch('payment_method_id') && paymentMethods.find(m => m.id === form.watch('payment_method_id'))?.requires_reference && (
              <Input {...form.register('payment_reference')} label="Referencia (N° tarjeta, transferencia, etc.)" placeholder="Últimos 4 dígitos / N° operación" />
            )}

            <div className="grid grid-cols-2 gap-4">
              <Input
                {...form.register('discount', { valueAsNumber: true })}
                type="number"
                label="Descuento general"
                step="0.01"
                min="0"
                placeholder="0.00"
              />
              <Input
                {...form.register('tax', { valueAsNumber: true })}
                type="number"
                label="Impuestos"
                step="0.01"
                min="0"
                placeholder="0.00"
              />
            </div>

            <Textarea {...form.register('notes')} label="Notas" rows={2} placeholder="Observaciones..." />

            {/* Totals */}
            <div className="border-t border-rosa-100 pt-4 space-y-2">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
              {totalDiscount > 0 && <div className="flex justify-between text-sm text-green-600"><span>Descuento</span><span>−{formatCurrency(totalDiscount)}</span></div>}
              {tax > 0 && <div className="flex justify-between text-sm"><span>Impuestos</span><span>+{formatCurrency(tax)}</span></div>}
              <div className="flex justify-between text-xl font-bold text-gray-900 border-t border-rosa-100 pt-2">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>

            <Button variant="primary" size="lg" fullWidth onClick={() => form.handleSubmit(onSubmit)()} loading={processing} disabled={cart.length === 0 || processing}>
              {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Procesar Venta'}
            </Button>
          </CardBody>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardBody className="p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Acciones rápidas</h3>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => setViewMode('history')}>
                <ArrowLeft className="w-4 h-4" /> Historial
              </Button>
              <Button variant="secondary" size="sm" onClick={clearCart} disabled={cart.length === 0}>
                <Trash2 className="w-4 h-4" /> Limpiar carrito
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  )

  // History View
  const historyView = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Historial de Ventas</h1>
          <p className="page-subtitle">Todas las ventas realizadas</p>
        </div>
        <Button variant="primary" onClick={() => setViewMode('pos')}><Plus className="w-4 h-4" /> Nueva venta</Button>
      </div>

      <Card>
        <CardBody className="p-0">
          <Table
            data={sales}
            columns={[
              { key: 'sale_number', header: 'N° Venta', sortable: true },
              { key: 'customer_name', header: 'Cliente', sortable: true, render: (s: Sale) => s.customer_name || <span className="text-rosa-400">Consumidor final</span> },
              { key: 'created_at', header: 'Fecha', sortable: true, render: (s: Sale) => formatDateTime(s.created_at) },
              { key: 'payment_method_name', header: 'Pago', sortable: true },
              { key: 'total', header: 'Total', sortable: true, render: (s: Sale) => formatCurrency(s.total) },
              { key: 'status', header: 'Estado', render: (s: Sale) => <Badge variant={s.status === 'completed' ? 'success' : 'danger'}>{s.status}</Badge> },
              {
                key: 'actions',
                header: 'Acciones',
                render: (_s: Sale) => (
                  <Dropdown
                    trigger={<Button variant="ghost" size="sm"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg></Button>}
                    items={[
                      { label: 'Ver detalles', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>, onClick: () => { } },
                    ] as { label: string; icon: React.ReactNode; onClick: () => void }[]}
                  />
                ),
              },
            ]}
            keyExtractor={(s) => s.id}
            emptyMessage="No hay ventas registradas"
            loading={salesLoading}
          />
          {sales.length > 0 && (
            <div className="px-6 py-4 border-t border-rosa-100">
              <button className="btn btn-secondary" onClick={() => setCurrentPage(p => p - 1)} disabled={currentPage === 1}>Anterior</button>
              <span className="px-4 text-sm text-rosa-600">Página {currentPage}</span>
              <button className="btn btn-secondary" onClick={() => setCurrentPage(p => p + 1)}>Siguiente</button>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Punto de Venta (POS)</h1>
          <p className="page-subtitle">Registra ventas rápidamente</p>
        </div>
        <div className="flex gap-2">
          <Button variant={viewMode === 'pos' ? 'primary' : 'secondary'} onClick={() => setViewMode('pos')}>
            <Receipt className="w-4 h-4" /> POS
          </Button>
          <Button variant={viewMode === 'history' ? 'primary' : 'secondary'} onClick={() => setViewMode('history')}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> Historial
          </Button>
        </div>
      </div>

      {viewMode === 'pos' ? posView : historyView}
    </div>
  )
}