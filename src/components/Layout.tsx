import { Outlet, NavLink, useLocation, useNavigate, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { Menu, X, LogOut, User, Settings, LayoutDashboard, Package, ShoppingCart, Truck, Users, BarChart3, Settings as SettingsIcon } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Avatar } from './ui/Avatar'
import { Dropdown, DropdownItem } from './ui/Dropdown'

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Productos', href: '/productos', icon: Package },
  { name: 'Ventas (POS)', href: '/ventas', icon: ShoppingCart },
  { name: 'Compras', href: '/compras', icon: Truck },
  { name: 'Proveedores', href: '/proveedores', icon: Users },
  { name: 'Movimientos', href: '/movimientos', icon: BarChart3 },
  { name: 'Estadísticas', href: '/estadisticas', icon: BarChart3 },
  { name: 'Configuración', href: '/configuracion', icon: SettingsIcon },
]

export function Layout() {
  const { user, profile, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  const userMenuItems: DropdownItem[] = [
    { label: 'Mi perfil', icon: <User className="w-4 h-4" />, onClick: () => navigate('/configuracion') },
    { label: 'Configuración', icon: <Settings className="w-4 h-4" />, onClick: () => navigate('/configuracion') },
    { divider: true, label: '', onClick: () => { } },
    { label: 'Cerrar sesión', icon: <LogOut className="w-4 h-4" />, onClick: signOut, danger: true },
  ]

  return (
    <div className="min-h-screen bg-crema-50 flex">
      {/* Sidebar Desktop & Mobile */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-rosa-100 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Navegación principal"
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-4 border-b border-rosa-100 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3">
              <img src="/preview.webp" alt="La Chica de los Plumones" className="w-10 h-10 rounded-xl object-cover" />
              <div>
                <h1 className="font-display font-bold text-fucsia-700 text-lg leading-tight">La Chica de los Plumones</h1>
                <p className="text-xs text-rosa-500">Gestión Comercial</p>
              </div>
            </Link>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:bg-rosa-50 hover:text-fucsia-700"
              aria-label="Cerrar menú"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="Menú principal">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href))
              const Icon = item.icon
              return (
                <NavLink
                  key={item.name}
                  to={item.href}
                  className={`sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                  <span>{item.name}</span>
                </NavLink>
              )
            })}
          </nav>

          {/* User info */}
          <div className="p-4 border-t border-rosa-100">
            <Link to="/configuracion" className="flex items-center gap-3 hover:bg-rosa-50 p-2 rounded-xl transition-colors">
              <Avatar name={profile?.full_name || user?.email || 'Usuario'} size="md" src={profile?.avatar_url || undefined} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{profile?.full_name || user?.email}</p>
                <p className="text-xs text-rosa-500 capitalize">{profile?.role || 'vendedor'}</p>
              </div>
            </Link>
          </div>
        </div>
      </aside>

      {/* Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-rosa-100">
          <div className="flex items-center justify-between h-16 px-4 lg:px-6">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl text-gray-500 hover:bg-rosa-50 hover:text-fucsia-700 transition-colors"
                aria-label="Abrir menú"
                aria-expanded={mobileMenuOpen}
              >
                <Menu className="w-6 h-6" />
              </button>

              <h1 className="text-xl font-display font-bold text-gray-900 hidden sm:block">
                {navigation.find(n => location.pathname === n.href || (n.href !== '/' && location.pathname.startsWith(n.href)))?.name || 'Dashboard'}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <Dropdown
                trigger={<Avatar name={profile?.full_name || user?.email || 'Usuario'} size="sm" src={profile?.avatar_url || undefined} />}
                items={userMenuItems}
              />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}