import { useEffect, useState } from 'react'
import { supabase } from '../integrations/supabase/client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Edit, Trash2, Save, Building2, DollarSign, CreditCard, Tag, AlertTriangle, User, Package } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Textarea } from '../components/ui/Textarea'
import { Card, CardHeader, CardBody, CardFooter } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Table } from '../components/ui/Table'
import { Modal, ConfirmDialog } from '../components/ui/Modal'
import { Avatar } from '../components/ui/Avatar'
import { toast } from 'sonner'
import { useAuth } from '../contexts/AuthContext'

interface BusinessSettings {
  id: string
  name: string
  address: string | null
  phone: string | null
  email: string | null
  cuit: string | null
  logo_url: string | null
  currency: string
  currency_symbol: string
  low_stock_threshold: number
}

interface Category {
  id: string
  name: string
  description: string | null
  color: string | null
  icon: string | null
  is_active: boolean
  sort_order: number
}

interface PaymentMethod {
  id: string
  name: string
  description: string | null
  is_active: boolean
  requires_reference: boolean
  sort_order: number
}

const businessSchema = z.object({
  name: z.string().min(1, 'Nombre es requerido'),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  cuit: z.string().optional(),
  currency: z.string().default('ARS'),
  currency_symbol: z.string().default('$'),
  low_stock_threshold: z.number().min(1).default(5),
})

const categorySchema = z.object({
  name: z.string().min(1, 'Nombre es requerido'),
  description: z.string().optional(),
  color: z.string().default('#D41491'),
  icon: z.string().optional(),
  is_active: z.boolean().default(true),
  sort_order: z.number().default(0),
})

const paymentMethodSchema = z.object({
  name: z.string().min(1, 'Nombre es requerido'),
  description: z.string().optional(),
  is_active: z.boolean().default(true),
  requires_reference: z.boolean().default(false),
  sort_order: z.number().default(0),
})

type BusinessForm = z.infer<typeof businessSchema>
type CategoryForm = z.infer<typeof categorySchema>
type PaymentMethodForm = z.infer<typeof paymentMethodSchema>

export function SettingsPage() {
  const { profile, updateProfile, user } = useAuth()
  const [activeTab, setActiveTab] = useState<'business' | 'categories' | 'payment_methods' | 'inventory' | 'account'>('business')
  const [loading, setLoading] = useState(true)
  const [business, setBusiness] = useState<BusinessSettings | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [logoPreview, setLogoPreview] = useState<string | null>(null)

  // Business form
  const businessForm = useForm<BusinessForm>({
    resolver: zodResolver(businessSchema),
    defaultValues: { name: '', address: '', phone: '', email: '', cuit: '', currency: 'ARS', currency_symbol: '$', low_stock_threshold: 5 },
  })

  // Category form
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [deleteCategory, setDeleteCategory] = useState<Category | null>(null)
  const categoryForm = useForm<CategoryForm>({ resolver: zodResolver(categorySchema), defaultValues: { name: '', description: '', color: '#D41491', icon: '', is_active: true, sort_order: 0 } })

  // Payment method form
  const [paymentModalOpen, setPaymentModalOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState<PaymentMethod | null>(null)
  const [deletePayment, setDeletePayment] = useState<PaymentMethod | null>(null)
  const paymentForm = useForm<PaymentMethodForm>({ resolver: zodResolver(paymentMethodSchema), defaultValues: { name: '', description: '', is_active: true, requires_reference: false, sort_order: 0 } })

  // Profile form
  const profileForm = useForm({ resolver: zodResolver(z.object({ full_name: z.string().min(1), email: z.string().email() })), defaultValues: { full_name: '', email: '' } })

  const fetchData = async () => {
    try {
      setLoading(true)
      const [{ data: businessData }, { data: categoriesData }, { data: paymentsData }] = await Promise.all([
        supabase.from('business_settings').select('*').limit(1).single(),
        supabase.from('categories').select('*').order('sort_order'),
        supabase.from('payment_methods').select('*').order('sort_order'),
      ])
      if (businessData) { setBusiness(businessData); businessForm.reset({ name: businessData.name, address: businessData.address || '', phone: businessData.phone || '', email: businessData.email || '', cuit: businessData.cuit || '', currency: businessData.currency, currency_symbol: businessData.currency_symbol, low_stock_threshold: businessData.low_stock_threshold }); setLogoPreview(businessData.logo_url) }
      if (categoriesData) setCategories(categoriesData)
      if (paymentsData) setPaymentMethods(paymentsData)
      if (profile) profileForm.reset({ full_name: profile.full_name || '', email: user?.email || '' })
    } catch (error) {
      toast.error('Error al cargar configuración')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => setLogoPreview(event.target?.result as string)
      reader.readAsDataURL(file)
    }
  }

  const saveBusiness = async (data: BusinessForm) => {
    try {
      if (!business?.id) throw new Error('No hay configuración de negocio')
      const { error } = await supabase.from('business_settings').update(data).eq('id', business.id)
      if (error) throw error
      toast.success('Configuración guardada')
      fetchData()
    } catch (error) { toast.error('Error al guardar'); console.error(error) }
  }

  const saveCategory = async (data: CategoryForm) => {
    try {
      const payload = {
        name: data.name,
        description: data.description || null,
        color: data.color,
        icon: data.icon || null,
        is_active: data.is_active,
        sort_order: data.sort_order,
      }
      if (editingCategory) { await supabase.from('categories').update(payload).eq('id', editingCategory.id) }
      else { await supabase.from('categories').insert(payload) }
      toast.success(editingCategory ? 'Categoría actualizada' : 'Categoría creada')
      setCategoryModalOpen(false); fetchData()
    } catch (error) { toast.error('Error al guardar'); console.error(error) }
  }

  const deleteCategoryConfirm = async (cat: Category) => {
    try { await supabase.from('categories').update({ is_active: false }).eq('id', cat.id); toast.success('Categoría desactivada'); fetchData() }
    catch (error) { toast.error('Error al desactivar'); console.error(error) }
    setDeleteCategory(null)
  }

  const savePayment = async (data: PaymentMethodForm) => {
    try {
      const payload = {
        name: data.name,
        description: data.description || null,
        is_active: data.is_active,
        requires_reference: data.requires_reference,
        sort_order: data.sort_order,
      }
      if (editingPayment) { await supabase.from('payment_methods').update(payload).eq('id', editingPayment.id) }
      else { await supabase.from('payment_methods').insert(payload) }
      toast.success(editingPayment ? 'Método actualizado' : 'Método creado')
      setPaymentModalOpen(false); fetchData()
    } catch (error) { toast.error('Error al guardar'); console.error(error) }
  }

  const deletePaymentConfirm = async (pm: PaymentMethod) => {
    try { await supabase.from('payment_methods').update({ is_active: false }).eq('id', pm.id); toast.success('Método desactivado'); fetchData() }
    catch (error) { toast.error('Error al desactivar'); console.error(error) }
    setDeletePayment(null)
  }

  const saveProfile = async (data: { full_name: string; email: string }) => {
    const { error } = await updateProfile({ full_name: data.full_name })
    if (error) { toast.error('Error al actualizar perfil'); return }
    if (data.email !== user?.email) {
      const { error: emailError } = await supabase.auth.updateUser({ email: data.email })
      if (emailError) { toast.error('Error al actualizar email'); return }
    }
    toast.success('Perfil actualizado')
  }

  const tabs = [
    { id: 'business', label: 'Negocio', icon: Building2 },
    { id: 'categories', label: 'Categorías', icon: Tag },
    { id: 'payment_methods', label: 'Métodos de pago', icon: CreditCard },
    { id: 'inventory', label: 'Inventario', icon: AlertTriangle },
    { id: 'account', label: 'Mi cuenta', icon: User },
  ]

  return (
    <div className="space-y-6">
      <div className="page-header"><h1 className="page-title">Configuración</h1><p className="page-subtitle">Personaliza tu sistema</p></div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6" role="tablist">
        {tabs.map(tab => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`btn ${activeTab === tab.id ? 'btn-primary' : 'btn-secondary'} gap-2`}
              role="tab"
              aria-selected={activeTab === tab.id}
            >
              <Icon className="w-4 h-4" /> {tab.label}
            </button>
          )
        })}
      </div>

      {loading ? (
        <Card className="animate-pulse h-64" />
      ) : (
        <>
          {/* Business Tab */}
          {activeTab === 'business' && (
            <Card>
              <CardHeader><h3 className="font-semibold text-gray-900 flex items-center gap-2"><Building2 className="w-5 h-5 text-fucsia" /> Información del negocio</h3></CardHeader>
              <CardBody>
                <form onSubmit={businessForm.handleSubmit(saveBusiness)} className="space-y-4 max-w-2xl">
                  <div className="flex items-start gap-6">
                    <div className="relative">
                      <img src={logoPreview || '/preview.webp'} alt="Logo" className="w-24 h-24 rounded-xl object-cover border-2 border-rosa-200" />
                      <label className="absolute bottom-0 right-0 bg-fucsia text-white p-2 rounded-full cursor-pointer hover:bg-fucsia-600">
                        <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      </label>
                    </div>
                    <div className="flex-1 space-y-4">
                      <Input {...businessForm.register('name')} label="Nombre del negocio *" error={businessForm.formState.errors.name?.message} />
                      <Input {...businessForm.register('email')} type="email" label="Email" error={businessForm.formState.errors.email?.message} />
                      <Input {...businessForm.register('phone')} label="Teléfono" />
                      <Input {...businessForm.register('address')} label="Dirección" />
                      <Input {...businessForm.register('cuit')} label="CUIT" />
                      <div className="grid grid-cols-3 gap-4">
                        <Select {...businessForm.register('currency')} label="Moneda" options={[{ value: 'ARS', label: 'Peso Argentino (ARS)' }, { value: 'USD', label: 'Dólar (USD)' }]} />
                        <Input {...businessForm.register('currency_symbol')} label="Símbolo" placeholder="$" />
                        <Input {...businessForm.register('low_stock_threshold', { valueAsNumber: true })} type="number" label="Umbral stock bajo" min="1" />
                      </div>
                    </div>
                  </div>
                  <CardFooter>
                    <Button type="submit" variant="primary"><Save className="w-4 h-4" /> Guardar cambios</Button>
                  </CardFooter>
                </form>
              </CardBody>
            </Card>
          )}

          {/* Categories Tab */}
          {activeTab === 'categories' && (
            <Card>
              <CardHeader className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2"><Tag className="w-5 h-5 text-fucsia" /> Categorías</h3>
                <Button variant="primary" onClick={() => { categoryForm.reset({ name: '', description: '', color: '#D41491', icon: '', is_active: true, sort_order: 0 }); setEditingCategory(null); setCategoryModalOpen(true); }}><Plus className="w-4 h-4" /> Nueva</Button>
              </CardHeader>
              <CardBody className="p-0">
                <Table
                  data={categories}
                  columns={[
                    { key: 'color', header: '', render: (c: Category) => <div className="w-6 h-6 rounded" style={{ backgroundColor: c.color || '#D41491' }} /> },
                    { key: 'name', header: 'Nombre', sortable: true },
                    { key: 'description', header: 'Descripción', render: (c: Category) => c.description || <span className="text-rosa-400">—</span> },
                    { key: 'is_active', header: 'Estado', render: (c: Category) => <Badge variant={c.is_active ? 'success' : 'danger'}>{c.is_active ? 'Activa' : 'Inactiva'}</Badge> },
                    { key: 'sort_order', header: 'Orden' },
                    { key: 'actions', header: 'Acciones', render: (c: Category) => (
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => { setEditingCategory(c); categoryForm.reset({ name: c.name, description: c.description || '', color: c.color || '#D41491', icon: c.icon || '', is_active: c.is_active, sort_order: c.sort_order }); setCategoryModalOpen(true); }}><Edit className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteCategory(c)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                      </div>
                    )},
                  ]}
                  keyExtractor={(c) => c.id}
                  emptyMessage="No hay categorías"
                />
              </CardBody>
            </Card>
          )}

          {/* Payment Methods Tab */}
          {activeTab === 'payment_methods' && (
            <Card>
              <CardHeader className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2"><CreditCard className="w-5 h-5 text-fucsia" /> Métodos de pago</h3>
                <Button variant="primary" onClick={() => { paymentForm.reset({ name: '', description: '', is_active: true, requires_reference: false, sort_order: 0 }); setEditingPayment(null); setPaymentModalOpen(true); }}><Plus className="w-4 h-4" /> Nuevo</Button>
              </CardHeader>
              <CardBody className="p-0">
                <Table
                  data={paymentMethods}
                  columns={[
                    { key: 'name', header: 'Nombre', sortable: true },
                    { key: 'description', header: 'Descripción', render: (p: PaymentMethod) => p.description || <span className="text-rosa-400">—</span> },
                    { key: 'requires_reference', header: 'Requiere ref.', render: (p: PaymentMethod) => <Badge variant={p.requires_reference ? 'primary' : 'outline'}>{p.requires_reference ? 'Sí' : 'No'}</Badge> },
                    { key: 'is_active', header: 'Estado', render: (p: PaymentMethod) => <Badge variant={p.is_active ? 'success' : 'danger'}>{p.is_active ? 'Activo' : 'Inactivo'}</Badge> },
                    { key: 'sort_order', header: 'Orden' },
                    { key: 'actions', header: 'Acciones', render: (p: PaymentMethod) => (
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => { setEditingPayment(p); paymentForm.reset({ name: p.name, description: p.description || '', is_active: p.is_active, requires_reference: p.requires_reference, sort_order: p.sort_order }); setPaymentModalOpen(true); }}><Edit className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeletePayment(p)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                      </div>
                    )},
                  ]}
                  keyExtractor={(p) => p.id}
                  emptyMessage="No hay métodos de pago"
                />
              </CardBody>
            </Card>
          )}

          {/* Inventory Tab */}
          {activeTab === 'inventory' && (
            <Card>
              <CardHeader><h3 className="font-semibold text-gray-900 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-amarillo-500" /> Parámetros de inventario</h3></CardHeader>
              <CardBody>
                <div className="max-w-xl space-y-6">
                  <div className="p-4 bg-crema-50 rounded-xl">
                    <h4 className="font-medium text-gray-900 mb-2 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-amarillo-500" /> Umbral de stock bajo</h4>
                    <p className="text-rosa-600 mb-4">Cuando un producto tenga stock igual o menor a este valor, aparecerá en alertas.</p>
                    <Input {...businessForm.register('low_stock_threshold', { valueAsNumber: true })} type="number" label="Umbral" min="1" className="w-32" />
                  </div>
                  <div className="p-4 bg-crema-50 rounded-xl">
                    <h4 className="font-medium text-gray-900 mb-2 flex items-center gap-2"><DollarSign className="w-5 h-5 text-green-500" /> Moneda y formato</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <Select {...businessForm.register('currency')} label="Moneda" options={[{ value: 'ARS', label: 'ARS - Peso Argentino' }, { value: 'USD', label: 'USD - Dólar' }]} />
                      <Input {...businessForm.register('currency_symbol')} label="Símbolo" placeholder="$" />
                    </div>
                  </div>
                  <div className="p-4 bg-crema-50 rounded-xl">
                    <h4 className="font-medium text-gray-900 mb-2 flex items-center gap-2"><Package className="w-5 h-5 text-naranja" /> Unidades de medida comunes</h4>
                    <p className="text-rosa-600 text-sm">unidad, kg, g, metro, cm, litro, ml, caja, pack, docena</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

          {/* Account Tab */}
          {activeTab === 'account' && (
            <Card>
              <CardHeader><h3 className="font-semibold text-gray-900 flex items-center gap-2"><User className="w-5 h-5 text-fucsia" /> Mi cuenta</h3></CardHeader>
              <CardBody>
                <div className="max-w-md space-y-6">
                  <div className="flex items-center gap-4">
                    <Avatar name={profile?.full_name || user?.email || 'Usuario'} size="xl" src={profile?.avatar_url || undefined} />
                    <div>
                      <h4 className="text-lg font-semibold text-gray-900">{profile?.full_name || 'Sin nombre'}</h4>
                      <p className="text-rosa-500">{user?.email}</p>
                      <Badge variant="rosa" className="mt-2 capitalize">{profile?.role || 'vendedor'}</Badge>
                    </div>
                  </div>
                  <form onSubmit={profileForm.handleSubmit(saveProfile)} className="space-y-4">
                    <Input {...profileForm.register('full_name')} label="Nombre completo" error={profileForm.formState.errors.full_name?.message} />
                    <Input {...profileForm.register('email')} type="email" label="Email" error={profileForm.formState.errors.email?.message} />
                    <div className="pt-4 border-t border-rosa-100">
                      <h4 className="font-medium text-gray-900 mb-3">Cambiar contraseña</h4>
                      <p className="text-sm text-rosa-600">Usa la opción "¿Olvidaste tu contraseña?" en la pantalla de login para restablecerla.</p>
                    </div>
                    <Button type="submit" variant="primary"><Save className="w-4 h-4" /> Guardar cambios</Button>
                  </form>
                </div>
              </CardBody>
            </Card>
          )}

          {/* Modals */}
          <Modal isOpen={categoryModalOpen} onClose={() => setCategoryModalOpen(false)} title={editingCategory ? 'Editar categoría' : 'Nueva categoría'} size="md">
            <form onSubmit={categoryForm.handleSubmit(saveCategory)} className="space-y-4">
              <Input {...categoryForm.register('name')} label="Nombre *" error={categoryForm.formState.errors.name?.message} />
              <Textarea {...categoryForm.register('description')} label="Descripción" rows={2} />
              <div className="grid grid-cols-2 gap-4">
                <Input {...categoryForm.register('color')} type="color" label="Color" />
                <Input {...categoryForm.register('icon')} label="Icono (opcional)" placeholder="package, tag, etc." />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" {...categoryForm.register('is_active')} className="w-4 h-4 rounded border-rosa-300 text-fucsia focus:ring-fucsia-200" /><span className="text-sm">Activa</span></label>
                <Input {...categoryForm.register('sort_order', { valueAsNumber: true })} type="number" label="Orden" className="w-24" min="0" />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-rosa-100">
                <Button type="button" variant="secondary" onClick={() => setCategoryModalOpen(false)}>Cancelar</Button>
                <Button type="submit" variant="primary">{editingCategory ? 'Actualizar' : 'Crear'}</Button>
              </div>
            </form>
          </Modal>

          <ConfirmDialog isOpen={!!deleteCategory} onClose={() => setDeleteCategory(null)} onConfirm={() => deleteCategory && deleteCategoryConfirm(deleteCategory)} title="Desactivar categoría" message={`¿Desactivar "${deleteCategory?.name}"? No se podrá usar en nuevos productos.`} confirmText="Desactivar" variant="danger" />

          <Modal isOpen={paymentModalOpen} onClose={() => setPaymentModalOpen(false)} title={editingPayment ? 'Editar método de pago' : 'Nuevo método de pago'} size="md">
            <form onSubmit={paymentForm.handleSubmit(savePayment)} className="space-y-4">
              <Input {...paymentForm.register('name')} label="Nombre *" error={paymentForm.formState.errors.name?.message} />
              <Textarea {...paymentForm.register('description')} label="Descripción" rows={2} />
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" {...paymentForm.register('is_active')} className="w-4 h-4 rounded border-rosa-300 text-fucsia focus:ring-fucsia-200" /><span className="text-sm">Activo</span></label>
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" {...paymentForm.register('requires_reference')} className="w-4 h-4 rounded border-rosa-300 text-fucsia focus:ring-fucsia-200" /><span className="text-sm">Requiere referencia</span></label>
                <Input {...paymentForm.register('sort_order', { valueAsNumber: true })} type="number" label="Orden" className="w-24" min="0" />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-rosa-100">
                <Button type="button" variant="secondary" onClick={() => setPaymentModalOpen(false)}>Cancelar</Button>
                <Button type="submit" variant="primary">{editingPayment ? 'Actualizar' : 'Crear'}</Button>
              </div>
            </form>
          </Modal>

          <ConfirmDialog isOpen={!!deletePayment} onClose={() => setDeletePayment(null)} onConfirm={() => deletePayment && deletePaymentConfirm(deletePayment)} title="Desactivar método de pago" message={`¿Desactivar "${deletePayment?.name}"? No aparecerá en nuevas ventas.`} confirmText="Desactivar" variant="danger" />
        </>
      )}
    </div>
  )
}