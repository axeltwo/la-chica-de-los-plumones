import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../integrations/supabase/client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Search, Minus, Plus as PlusIcon, Trash2, Truck, Loader2, Package, Clock, CheckCircle } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Card, CardBody } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Table } from '../components/ui/Table'
import { Dropdown } from '../components/ui/Dropdown'
import { formatCurrency, formatDateTime, generatePurchaseNumber } from '../utils/formatters'
import { toast } from 'sonner'

interface Product {
  id: string
  sku: string
  name: string
  cost_price: number
  stock: number
  unit: string
}

interface Supplier {
  id: string
  name: string
}

interface PaymentMethod {
  id: string
  name: string
}

interface PurchaseItem {
  product: Product
  quantity: number
  discount: number
}

interface Purchase {
  id: string
  purchase_number: string
  supplier_name: string
  user_name: string | null
  subtotal: number
  discount: number
  tax: number
  total: number
  status: string
  created_at: string
  items_count: number
}

const purchaseSchema = z.object({
  supplier_id: z.string().min(1, 'Selecciona un proveedor'),
  payment_method_id: z.string().min(1, 'Selecciona un método de pago'),
  payment_reference: z.string().optional(),
  discount: z.number().min(0).default(0),
  tax: z.number().min(0).default(0),
  notes: z.string().optional(),
  expected_date: z.string().optional(),
})

type PurchaseForm = z.infer<typeof purchaseSchema>

export function PurchasesPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [cart, setCart] = useState<PurchaseItem[]>([])
  const [search, setSearch] = useState('')
  const [processing, setProcessing] = useState(false)
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [purchasesLoading, setPurchasesLoading] = useState(false)
  const [currentPage] = useState(1)
  const [pageSize] = useState(10)
  const [viewMode, setViewMode] = useState<'new' | 'history'>('new')

  const form = useForm<PurchaseForm>({
    resolver: zodResolver(purchaseSchema),
    defaultValues: {
      supplier_id: '',
      payment_method_id: '',
      payment_reference: '',
      discount: 0,
      tax: 0,
      notes: '',
      expected_date: '',
    },
  })

  const fetchData = useCallback(async () => {
    try {
      const [{ data: productsData }, { data: suppliersData }, { data: methodsData }] = await Promise.all([
        supabase.from('products_with_details').select('id, sku, name, cost_price, stock, unit').eq('is_active', true).order('name'),
        supabase.from('suppliers').select('id, name').eq('is_active', true).order('name'),
        supabase.from('payment_methods').select('id, name').eq('is_active', true).order('sort_order'),
      ])
      if (productsData) setProducts(productsData)
      if (suppliersData) setSuppliers(suppliersData)
      if (methodsData) setPaymentMethods(methodsData)
    } catch (error) {
      toast.error('Error al cargar datos')
      console.error(error)
    }
  }, [])

  const fetchPurchases = async () => {
    setPurchasesLoading(true)
    try {
      const { data, error } = await supabase
        .from('purchases_summary')
        .select('*')
        .order('created_at', { ascending: false })
        .range((currentPage - 1) * pageSize, currentPage * pageSize - 1)
      if (error) throw error
      if (data) setPurchases(data)
    } catch (error) {
      toast.error('Error al cargar compras')
      console.error(error)
    } finally {
      setPurchasesLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    fetchPurchases()
  }, [currentPage])

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  )

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id)
      if (existing) {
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
      return prev.map(i => i.product.id === productId ? { ...i, quantity: newQty } : i)
    })
  }

  const updateDiscount = (productId: string, discount: number) => {
    setCart(prev => prev.map(i => i.product.id === productId ? { ...i, discount: Math.max(0, discount) } : i))
  }

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(i => i.product.id !== productId))
  }

  const clearCart = () => setCart([])

  const subtotal = cart.reduce((sum, item) => sum + item.product.cost_price * item.quantity, 0)
  const totalDiscount = cart.reduce((sum, item) => sum + item.discount, 0) + (form.watch('discount') || 0)
  const tax = form.watch('tax') || 0
  const total = subtotal - totalDiscount + tax

  const onSubmit = async (data: PurchaseForm) => {
    if (cart.length === 0) {
      toast.error('Agrega al menos un producto')
      return
    }
    if (!data.supplier_id || !data.payment_method_id) {
      toast.error('Completa todos los campos requeridos')
      return
    }

    setProcessing(true)
    try {
      const purchaseNumber = generatePurchaseNumber()
      const items = cart.map(item => ({
        product_id: item.product.id,
        quantity: item.quantity,
        unit_cost: item.product.cost_price,
        discount: item.discount,
      }))

      const { data: _purchaseId, error } = await supabase.rpc('create_purchase', {
        p_purchase_number: purchaseNumber,
        p_supplier_id: data.supplier_id,
        p_user_id: (await supabase.auth.getUser()).data.user?.id ?? '',
        p_items: items,
        p_payment_method_id: data.payment_method_id,
        p_payment_reference: data.payment_reference || null,
        p_discount: data.discount || 0,
        p_tax: data.tax || 0,
        p_notes: data.notes || null,
        p_expected_date: data.expected_date || null,
      })

      if (error) throw error

      toast.success(`Compra ${purchaseNumber} registrada (pendiente de recepción)`)
      clearCart()
      form.reset({ discount: 0, tax: 0 })
      fetchData()
      fetchPurchases()
    } catch (error) {
      toast.error('Error al registrar la compra')
      console.error(error)
    } finally {
      setProcessing(false)
    }
  }

  // New Purchase View
  const newPurchaseView = (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardBody className="p-4">
            <div className="relative">
              <Input
                placeholder="Buscar producto por nombre o SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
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
                    <div className="w-10 h-10 rounded-lg bg-naranja-100 flex items-center justify-center">
                      <span className="text-sm font-medium text-naranja-700">{product.sku}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{product.name}</p>
                      <p className="text-sm text-naranja-500">{formatCurrency(product.cost_price)} • Stock: {product.stock} {product.unit}</p>
                    </div>
                    <PlusIcon className="w-5 h-5 text-naranja-400" />
                  </button>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-0">
            <div className="card-header flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <Package className="w-5 h-5 text-naranja" />
                Items de la compra ({cart.length})
              </h3>
              {cart.length > 0 && <Button variant="ghost" size="sm" onClick={clearCart}><Trash2 className="w-4 h-4" /> Limpiar</Button>}
            </div>
            {cart.length === 0 ? (
              <div className="p-12 text-center text-rosa-500"><Package className="w-12 h-12 mx-auto mb-3 opacity-50" /><p>Agrega productos a la compra</p></div>
            ) : (
              <div className="p-4 space-y-3 max-h-[400px] overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex items-center gap-3 p-3 bg-crema-50 rounded-xl">
                    <div className="w-12 h-12 rounded-lg bg-naranja-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-medium text-naranja-700">{item.product.sku}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{item.product.name}</p>
                      <p className="text-sm text-naranja-500">{formatCurrency(item.product.cost_price)} c/u</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => updateQuantity(item.product.id, -1)}><Minus className="w-4 h-4" /></Button>
                      <span className="w-10 text-center font-medium">{item.quantity}</span>
                      <Button variant="outline" size="sm" onClick={() => updateQuantity(item.product.id, 1)}><PlusIcon className="w-4 h-4" /></Button>
                    </div>
                    <Input type="number" value={item.discount} onChange={(e) => updateDiscount(item.product.id, parseFloat(e.target.value) || 0)} className="w-24" step="0.01" min="0" placeholder="Desc." />
                    <Button variant="ghost" size="sm" onClick={() => removeFromCart(item.product.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                    <p className="font-semibold text-gray-900 w-24 text-right">{formatCurrency(item.product.cost_price * item.quantity - item.discount)}</p>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardBody className="p-4 space-y-4">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2"><Truck className="w-5 h-5 text-naranja" /> Datos de la compra</h3>

            <Select label="Proveedor *" options={[{ value: '', label: 'Seleccionar...' }, ...suppliers.map(s => ({ value: s.id, label: s.name }))]} {...form.register('supplier_id')} error={form.formState.errors.supplier_id?.message} />
            <Select label="Método de pago *" options={[{ value: '', label: 'Seleccionar...' }, ...paymentMethods.map(m => ({ value: m.id, label: m.name }))]} {...form.register('payment_method_id')} error={form.formState.errors.payment_method_id?.message} />
            <Input {...form.register('payment_reference')} label="Referencia (opcional)" placeholder="N° factura, remito, etc." />
            <Input {...form.register('expected_date')} type="date" label="Fecha esperada" />
            <div className="grid grid-cols-2 gap-4">
              <Input {...form.register('discount', { valueAsNumber: true })} type="number" label="Descuento general" step="0.01" min="0" />
              <Input {...form.register('tax', { valueAsNumber: true })} type="number" label="Impuestos" step="0.01" min="0" />
            </div>
            <Textarea {...form.register('notes')} label="Notas" rows={2} placeholder="Observaciones..." />

            <div className="border-t border-rosa-100 pt-4 space-y-2">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
              {totalDiscount > 0 && <div className="flex justify-between text-sm text-green-600"><span>Descuento</span><span>−{formatCurrency(totalDiscount)}</span></div>}
              {tax > 0 && <div className="flex justify-between text-sm"><span>Impuestos</span><span>+{formatCurrency(tax)}</span></div>}
              <div className="flex justify-between text-xl font-bold text-gray-900 border-t border-rosa-100 pt-2"><span>Total</span><span>{formatCurrency(total)}</span></div>
            </div>

            <Button variant="primary" size="lg" fullWidth onClick={() => form.handleSubmit(onSubmit)()} loading={processing} disabled={cart.length === 0 || processing}>
              {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Registrar compra'}
            </Button>
          </CardBody>
        </Card>
      </div>
    </div>
  )

  // History View
  const historyView = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="page-title">Historial de Compras</h1><p className="page-subtitle">Todas las compras registradas</p></div>
        <Button variant="primary" onClick={() => setViewMode('new')}><Plus className="w-4 h-4" /> Nueva compra</Button>
      </div>

      <Card>
        <CardBody className="p-0">
          <Table
            data={purchases}
            columns={[
              { key: 'purchase_number', header: 'N° Compra', sortable: true },
              { key: 'supplier_name', header: 'Proveedor', sortable: true },
              { key: 'created_at', header: 'Fecha', sortable: true, render: (p: Purchase) => formatDateTime(p.created_at) },
              { key: 'status', header: 'Estado', sortable: true, render: (p: Purchase) => <Badge variant={p.status === 'received' ? 'success' : p.status === 'pending' ? 'warning' : 'danger'}>{p.status === 'received' ? 'Recibida' : p.status === 'pending' ? 'Pendiente' : 'Cancelada'}</Badge> },
              { key: 'total', header: 'Total', sortable: true, render: (p: Purchase) => formatCurrency(p.total) },
              { key: 'items_count', header: 'Items', sortable: true },
              {
                key: 'actions',
                header: 'Acciones',
                render: (p: Purchase) => (
                  <Dropdown
                    trigger={<Button variant="ghost" size="sm"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg></Button>}
                    items={[
                      { label: 'Ver detalles', onClick: () => { } },
                      p.status === 'pending' && { label: 'Marcar como recibida', icon: <CheckCircle className="w-4 h-4" />, onClick: async () => {
                        const { error } = await supabase.rpc('receive_purchase', { p_purchase_id: p.id, p_user_id: (await supabase.auth.getUser()).data.user?.id ?? '' })
                        if (error) toast.error('Error al recibir compra')
                        else { toast.success('Compra recibida y stock actualizado'); fetchPurchases(); fetchData(); }
                      }},
                    ].filter(Boolean) as { label: string; onClick: () => void; icon?: React.ReactNode; danger?: boolean }[]}
                  />
                ),
              },
            ]}
            keyExtractor={(p) => p.id}
            emptyMessage="No hay compras registradas"
            loading={purchasesLoading}
          />
        </CardBody>
      </Card>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="page-title">Compras</h1><p className="page-subtitle">Registra compras a proveedores y actualiza inventario</p></div>
        <div className="flex gap-2">
          <Button variant={viewMode === 'new' ? 'primary' : 'secondary'} onClick={() => setViewMode('new')}><Truck className="w-4 h-4" /> Nueva compra</Button>
          <Button variant={viewMode === 'history' ? 'primary' : 'secondary'} onClick={() => setViewMode('history')}><Clock className="w-4 h-4" /> Historial</Button>
        </div>
      </div>
      {viewMode === 'new' ? newPurchaseView : historyView}
    </div>
  )
}