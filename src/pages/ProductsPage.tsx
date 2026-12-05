import { useEffect, useState } from 'react'
import { supabase } from '../integrations/supabase/client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Search, Edit, Trash2, Image, ChevronDown, X } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Card, CardBody } from '../components/ui/Card'
import { Badge, StockBadge } from '../components/ui/Badge'
import { Table, Pagination } from '../components/ui/Table'
import { Modal, ConfirmDialog } from '../components/ui/Modal'
import { Dropdown } from '../components/ui/Dropdown'
import { TableSkeleton } from '../components/ui/LoadingScreen'
import { formatCurrency, generateSKU } from '../utils/formatters'
import { toast } from 'sonner'

interface Product {
  id: string
  sku: string
  barcode: string | null
  name: string
  description: string | null
  category_id: string | null
  brand_id: string | null
  cost_price: number
  sale_price: number
  wholesale_price: number | null
  stock: number
  min_stock: number
  max_stock: number | null
  unit: string
  image_url: string | null
  is_active: boolean
  track_stock: boolean
  created_at: string
  updated_at: string
  category_name: string | null
  category_color: string | null
  brand_name: string | null
  stock_status: 'ok' | 'low' | 'out'
}

interface Category {
  id: string
  name: string
  color: string | null
}

interface Brand {
  id: string
  name: string
}

const productSchema = z.object({
  sku: z.string().min(1, 'SKU es requerido'),
  barcode: z.string().optional(),
  name: z.string().min(1, 'Nombre es requerido'),
  description: z.string().optional(),
  category_id: z.string().optional(),
  brand_id: z.string().optional(),
  cost_price: z.number().min(0, 'El costo debe ser >= 0'),
  sale_price: z.number().min(0, 'El precio debe ser >= 0'),
  wholesale_price: z.number().min(0).optional().nullable(),
  stock: z.number().min(0).default(0),
  min_stock: z.number().min(0).default(0),
  max_stock: z.number().min(0).optional().nullable(),
  unit: z.string().default('unidad'),
  track_stock: z.boolean().default(true),
  is_active: z.boolean().default(true),
})

type ProductForm = z.infer<typeof productSchema>

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out' | 'ok'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(10)
  const [sortBy, setSortBy] = useState<string>('name')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<Product | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  const form = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      sku: generateSKU(),
      barcode: '',
      name: '',
      description: '',
      category_id: '',
      brand_id: '',
      cost_price: 0,
      sale_price: 0,
      wholesale_price: null,
      stock: 0,
      min_stock: 5,
      max_stock: null,
      unit: 'unidad',
      track_stock: true,
      is_active: true,
    },
  })

  const fetchData = async () => {
    try {
      setLoading(true)
      const [{ data: productsData }, { data: categoriesData }, { data: brandsData }] = await Promise.all([
        supabase.from('products_with_details').select('*').order('name'),
        supabase.from('categories').select('id, name, color').eq('is_active', true).order('sort_order'),
        supabase.from('brands').select('id, name').eq('is_active', true).order('name'),
      ])
      if (productsData) setProducts(productsData)
      if (categoriesData) setCategories(categoriesData)
      if (brandsData) setBrands(brandsData)
    } catch (error) {
      toast.error('Error al cargar productos')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const filteredProducts = products
    .filter(p => {
      if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.sku.toLowerCase().includes(search.toLowerCase())) return false
      if (categoryFilter && p.category_id !== categoryFilter) return false
      if (stockFilter !== 'all' && p.stock_status !== stockFilter) return false
      return true
    })
    .sort((a, b) => {
      const aVal = a[sortBy as keyof Product]
      const bVal = b[sortBy as keyof Product]
      if (aVal == null && bVal == null) return 0
      if (aVal == null) return 1
      if (bVal == null) return -1
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1
      return 0
    })

  const paginatedProducts = filteredProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const totalPages = Math.ceil(filteredProducts.length / pageSize)

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(key)
      setSortOrder('asc')
    }
  }

  const openCreateModal = () => {
    form.reset({
      sku: generateSKU(),
      barcode: '',
      name: '',
      description: '',
      category_id: '',
      brand_id: '',
      cost_price: 0,
      sale_price: 0,
      wholesale_price: null,
      stock: 0,
      min_stock: 5,
      max_stock: null,
      unit: 'unidad',
      track_stock: true,
      is_active: true,
    })
    setEditingProduct(null)
    setImagePreview(null)
    setModalOpen(true)
  }

  const openEditModal = (product: Product) => {
    setEditingProduct(product)
    form.reset({
      sku: product.sku,
      barcode: product.barcode || '',
      name: product.name,
      description: product.description || '',
      category_id: product.category_id || '',
      brand_id: product.brand_id || '',
      cost_price: product.cost_price,
      sale_price: product.sale_price,
      wholesale_price: product.wholesale_price,
      stock: product.stock,
      min_stock: product.min_stock,
      max_stock: product.max_stock,
      unit: product.unit,
      track_stock: product.track_stock,
      is_active: product.is_active,
    })
    setImagePreview(product.image_url)
    setModalOpen(true)
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        setImagePreview(event.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const onSubmit = async (data: ProductForm) => {
    try {
      const payload = {
        ...data,
        wholesale_price: data.wholesale_price || null,
        max_stock: data.max_stock || null,
      }

      if (editingProduct) {
        const { error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', editingProduct.id)
        if (error) throw error
        toast.success('Producto actualizado')
      } else {
        const { error } = await supabase
          .from('products')
          .insert(payload)
        if (error) throw error
        toast.success('Producto creado')
      }
      setModalOpen(false)
      fetchData()
    } catch (error) {
      toast.error('Error al guardar producto')
      console.error(error)
    }
  }

  const handleDelete = async (product: Product) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_active: false })
        .eq('id', product.id)
      if (error) throw error
      toast.success('Producto desactivado')
      fetchData()
    } catch (error) {
      toast.error('Error al eliminar producto')
      console.error(error)
    }
    setDeleteConfirm(null)
  }

  const columns = [
    { key: 'image_url', header: '', render: (p: Product) => p.image_url ? <img src={p.image_url} alt={p.name} className="w-12 h-12 rounded-lg object-cover" /> : <div className="w-12 h-12 rounded-lg bg-rosa-100 flex items-center justify-center"><Image className="w-5 h-5 text-rosa-400" /></div> },
    { key: 'sku', header: 'SKU', sortable: true },
    { key: 'name', header: 'Producto', sortable: true, render: (p: Product) => <div><p className="font-medium">{p.name}</p><p className="text-xs text-rosa-500">{p.sku}</p></div> },
    { key: 'category_name', header: 'Categoría', sortable: true, render: (p: Product) => p.category_name ? <Badge variant="outline" style={{ borderColor: p.category_color || '#D41491', color: p.category_color || '#D41491' }}>{p.category_name}</Badge> : <span className="text-rosa-400">—</span> },
    { key: 'brand_name', header: 'Marca', sortable: true, render: (p: Product) => p.brand_name || <span className="text-rosa-400">—</span> },
    { key: 'cost_price', header: 'Costo', sortable: true, render: (p: Product) => formatCurrency(p.cost_price) },
    { key: 'sale_price', header: 'Precio', sortable: true, render: (p: Product) => formatCurrency(p.sale_price) },
    { key: 'stock', header: 'Stock', sortable: true, render: (p: Product) => <StockBadge stock={p.stock} minStock={p.min_stock} trackStock={p.track_stock} /> },
    {
      key: 'actions',
      header: 'Acciones',
      render: (p: Product) => (
        <Dropdown
          trigger={<Button variant="ghost" size="sm"><ChevronDown className="w-4 h-4" /></Button>}
          items={[
            { label: 'Editar', icon: <Edit className="w-4 h-4" />, onClick: () => openEditModal(p) },
            { label: 'Eliminar', icon: <Trash2 className="w-4 h-4" />, onClick: () => setDeleteConfirm(p), danger: true },
          ]}
        />
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Productos</h1>
          <p className="page-subtitle">Gestiona tu catálogo de productos e inventario</p>
        </div>
        <Button variant="primary" onClick={openCreateModal}><Plus className="w-4 h-4" /> Nuevo producto</Button>
      </div>

      {/* Filtros y búsqueda */}
      <Card>
        <CardBody className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="relative sm:col-span-2">
              <Input
                placeholder="Buscar por nombre o SKU..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                leftIcon={<Search className="w-5 h-5" />}
              />
            </div>
            <Select
              placeholder="Todas las categorías"
              options={[{ value: '', label: 'Todas' }, ...categories.map(c => ({ value: c.id, label: c.name }))]}
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
            />
            <Select
              placeholder="Estado de stock"
              options={[
                { value: 'all', label: 'Todos' },
                { value: 'ok', label: 'En stock' },
                { value: 'low', label: 'Stock bajo' },
                { value: 'out', label: 'Agotado' },
              ]}
              value={stockFilter}
              onChange={(e) => { setStockFilter(e.target.value as any); setCurrentPage(1); }}
            />
          </div>
        </CardBody>
      </Card>

      {/* Tabla de productos */}
      <Card>
        <CardBody className="p-0">
          {loading ? (
            <div className="p-4"><TableSkeleton rows={5} /></div>
          ) : (
            <>
              <Table
                data={paginatedProducts}
                columns={columns}
                keyExtractor={(p) => p.id}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={handleSort}
                emptyMessage="No se encontraron productos"
                loading={loading}
              />
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-rosa-100">
                  <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
                </div>
              )}
            </>
          )}
        </CardBody>
      </Card>

      {/* Modal crear/editar */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProduct ? 'Editar producto' : 'Nuevo producto'}
        size="lg"
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input {...form.register('sku')} label="SKU" disabled={!!editingProduct} />
            <Input {...form.register('barcode')} label="Código de barras (opcional)" />
            <Input {...form.register('name')} label="Nombre *" />
            <Select
              label="Categoría"
              options={[{ value: '', label: 'Sin categoría' }, ...categories.map(c => ({ value: c.id, label: c.name }))]}
              {...form.register('category_id')}
            />
            <Select
              label="Marca"
              options={[{ value: '', label: 'Sin marca' }, ...brands.map(b => ({ value: b.id, label: b.name }))]}
              {...form.register('brand_id')}
            />
            <Input
              {...form.register('cost_price', { valueAsNumber: true })}
              type="number"
              label="Precio de costo *"
              step="0.01"
              min="0"
              error={form.formState.errors.cost_price?.message}
            />
            <Input
              {...form.register('sale_price', { valueAsNumber: true })}
              type="number"
              label="Precio de venta *"
              step="0.01"
              min="0"
              error={form.formState.errors.sale_price?.message}
            />
            <Input
              {...form.register('wholesale_price', { valueAsNumber: true })}
              type="number"
              label="Precio mayorista (opcional)"
              step="0.01"
              min="0"
            />
            <Input
              {...form.register('stock', { valueAsNumber: true })}
              type="number"
              label="Stock inicial"
              min="0"
            />
            <Input
              {...form.register('min_stock', { valueAsNumber: true })}
              type="number"
              label="Stock mínimo"
              min="0"
            />
            <Input
              {...form.register('max_stock', { valueAsNumber: true })}
              type="number"
              label="Stock máximo (opcional)"
              min="0"
            />
            <Input {...form.register('unit')} label="Unidad" placeholder="unidad, kg, metro, etc." />
          </div>
          <Textarea {...form.register('description')} label="Descripción" rows={3} />
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" {...form.register('track_stock')} className="w-4 h-4 rounded border-rosa-300 text-fucsia focus:ring-fucsia-200" />
              <span className="text-sm">Controlar stock</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" {...form.register('is_active')} className="w-4 h-4 rounded border-rosa-300 text-fucsia focus:ring-fucsia-200" />
              <span className="text-sm">Activo</span>
            </label>
          </div>
          <div>
            <label className="label">Imagen</label>
            <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" id="product-image" ref={(el) => el?.click()} />
            <Button variant="outline" type="button" onClick={() => document.getElementById('product-image')?.click()} className="w-full">
              <Image className="w-4 h-4" /> {imagePreview ? 'Cambiar imagen' : 'Subir imagen'}
            </Button>
            {imagePreview && (
              <div className="relative mt-2">
                <img src={imagePreview} alt="Preview" className="w-24 h-24 rounded-xl object-cover" />
                <button type="button" onClick={() => setImagePreview(null)} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-rosa-100">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="primary">{editingProduct ? 'Actualizar' : 'Crear'}</Button>
          </div>
        </form>
      </Modal>

      {/* Confirmar eliminación */}
      <ConfirmDialog
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => deleteConfirm && handleDelete(deleteConfirm)}
        title="Desactivar producto"
        message={`¿Estás seguro de desactivar "${deleteConfirm?.name}"? El producto ya no aparecerá en ventas pero se conservará su historial.`}
        confirmText="Desactivar"
        variant="danger"
      />
    </div>
  )
}