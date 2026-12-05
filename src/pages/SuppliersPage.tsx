import { useEffect, useState } from 'react'
import { supabase } from '../integrations/supabase/client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Search, Edit, Trash2, Loader2, Mail, Phone, MapPin } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Textarea } from '../components/ui/Textarea'
import { Card, CardBody } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Table } from '../components/ui/Table'
import { Modal, ConfirmDialog } from '../components/ui/Modal'
import { formatDateTime } from '../utils/formatters'
import { toast } from 'sonner'

interface Supplier {
  id: string
  name: string
  contact_name: string | null
  email: string | null
  phone: string | null
  address: string | null
  cuit: string | null
  notes: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

const supplierSchema = z.object({
  name: z.string().min(1, 'Nombre es requerido'),
  contact_name: z.string().optional(),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  cuit: z.string().optional(),
  notes: z.string().optional(),
  is_active: z.boolean().default(true),
})

type SupplierForm = z.infer<typeof supplierSchema>

export function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<Supplier | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(10)

  const form = useForm<SupplierForm>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: '',
      contact_name: '',
      email: '',
      phone: '',
      address: '',
      cuit: '',
      notes: '',
      is_active: true,
    },
  })

  const fetchSuppliers = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('suppliers')
        .select('*')
        .order('name')
      if (error) throw error
      if (data) setSuppliers(data)
    } catch (error) {
      toast.error('Error al cargar proveedores')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSuppliers()
  }, [])

  const filteredSuppliers = suppliers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.contact_name?.toLowerCase().includes(search.toLowerCase()) ||
    s.email?.toLowerCase().includes(search.toLowerCase())
  )

  const paginatedSuppliers = filteredSuppliers.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const totalPages = Math.ceil(filteredSuppliers.length / pageSize)

  const openCreateModal = () => {
    form.reset({ name: '', contact_name: '', email: '', phone: '', address: '', cuit: '', notes: '', is_active: true })
    setEditingSupplier(null)
    setModalOpen(true)
  }

  const openEditModal = (supplier: Supplier) => {
    setEditingSupplier(supplier)
    form.reset({
      name: supplier.name,
      contact_name: supplier.contact_name || '',
      email: supplier.email || '',
      phone: supplier.phone || '',
      address: supplier.address || '',
      cuit: supplier.cuit || '',
      notes: supplier.notes || '',
      is_active: supplier.is_active,
    })
    setModalOpen(true)
  }

  const onSubmit = async (data: SupplierForm) => {
    try {
      const payload = {
        ...data,
        email: data.email || null,
        phone: data.phone || null,
        address: data.address || null,
        cuit: data.cuit || null,
        notes: data.notes || null,
      }

      if (editingSupplier) {
        const { error } = await supabase.from('suppliers').update(payload).eq('id', editingSupplier.id)
        if (error) throw error
        toast.success('Proveedor actualizado')
      } else {
        const { error } = await supabase.from('suppliers').insert(payload)
        if (error) throw error
        toast.success('Proveedor creado')
      }
      setModalOpen(false)
      fetchSuppliers()
    } catch (error) {
      toast.error('Error al guardar proveedor')
      console.error(error)
    }
  }

  const handleDelete = async (supplier: Supplier) => {
    try {
      const { error } = await supabase.from('suppliers').update({ is_active: false }).eq('id', supplier.id)
      if (error) throw error
      toast.success('Proveedor desactivado')
      fetchSuppliers()
    } catch (error) {
      toast.error('Error al desactivar proveedor')
      console.error(error)
    }
    setDeleteConfirm(null)
  }

  const columns = [
    { key: 'name', header: 'Proveedor', sortable: true, render: (s: Supplier) => <div><p className="font-medium">{s.name}</p>{s.contact_name && <p className="text-sm text-rosa-500">{s.contact_name}</p>}</div> },
    { key: 'email', header: 'Email', render: (s: Supplier) => s.email ? <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{s.email}</span> : <span className="text-rosa-400">—</span> },
    { key: 'phone', header: 'Teléfono', render: (s: Supplier) => s.phone ? <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{s.phone}</span> : <span className="text-rosa-400">—</span> },
    { key: 'address', header: 'Dirección', render: (s: Supplier) => s.address ? <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{s.address}</span> : <span className="text-rosa-400">—</span> },
    { key: 'cuit', header: 'CUIT', render: (s: Supplier) => s.cuit || <span className="text-rosa-400">—</span> },
    { key: 'is_active', header: 'Estado', render: (s: Supplier) => <Badge variant={s.is_active ? 'success' : 'danger'}> {s.is_active ? 'Activo' : 'Inactivo'} </Badge> },
    { key: 'created_at', header: 'Creado', sortable: true, render: (s: Supplier) => formatDateTime(s.created_at) },
    {
      key: 'actions',
      header: 'Acciones',
      render: (s: Supplier) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => openEditModal(s)}><Edit className="w-4 h-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(s)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Proveedores</h1>
          <p className="page-subtitle">Gestiona tus proveedores y su información de contacto</p>
        </div>
        <Button variant="primary" onClick={openCreateModal}><Plus className="w-4 h-4" /> Nuevo proveedor</Button>
      </div>

      <Card>
        <CardBody className="p-4">
          <Input placeholder="Buscar por nombre, contacto o email..." value={search} onChange={(e) => setSearch(e.target.value)} leftIcon={<Search className="w-5 h-5" />} />
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          {loading ? (
            <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin text-fucsia mx-auto" /></div>
          ) : (
            <>
              <Table
                data={paginatedSuppliers}
                columns={columns}
                keyExtractor={(s) => s.id}
                emptyMessage="No hay proveedores registrados"
                loading={loading}
              />
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-rosa-100 flex items-center justify-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setCurrentPage(p => p - 1)} disabled={currentPage === 1}>Anterior</Button>
                  <span className="text-sm text-rosa-600">Página {currentPage} de {totalPages}</span>
                  <Button variant="secondary" size="sm" onClick={() => setCurrentPage(p => p + 1)} disabled={currentPage === totalPages}>Siguiente</Button>
                </div>
              )}
            </>
          )}
        </CardBody>
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingSupplier ? 'Editar proveedor' : 'Nuevo proveedor'} size="lg">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <Input {...form.register('name')} label="Nombre *" error={form.formState.errors.name?.message} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input {...form.register('contact_name')} label="Contacto" />
            <Input {...form.register('email')} type="email" label="Email" error={form.formState.errors.email?.message} />
            <Input {...form.register('phone')} label="Teléfono" />
            <Input {...form.register('cuit')} label="CUIT" />
          </div>
          <Input {...form.register('address')} label="Dirección" />
          <Textarea {...form.register('notes')} label="Notas" rows={3} />
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" {...form.register('is_active')} className="w-4 h-4 rounded border-rosa-300 text-fucsia focus:ring-fucsia-200" />
              <span className="text-sm">Activo</span>
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-rosa-100">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="primary">{editingSupplier ? 'Actualizar' : 'Crear'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => deleteConfirm && handleDelete(deleteConfirm)}
        title="Desactivar proveedor"
        message={`¿Desactivar "${deleteConfirm?.name}"? No aparecerá en nuevas compras pero se conservará su historial.`}
        confirmText="Desactivar"
        variant="danger"
      />
    </div>
  )
}