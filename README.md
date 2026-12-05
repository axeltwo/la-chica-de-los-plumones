# La Chica de los Plumones - Sistema de Gestión Comercial

Sistema completo de gestión comercial e inventario para librería, desarrollado con React + TypeScript + Supabase.

## 🚀 Características

- **Dashboard** - Ventas del día/mes, ganancias, stock, alertas
- **Productos** - CRUD completo, categorías, marcas, stock, imágenes
- **Punto de Venta (POS)** - Carrito, descuentos, múltiples pagos, comprobantes
- **Compras** - Proveedores, recepción de mercadería, actualización automática de stock
- **Proveedores** - Gestión completa con historial de compras
- **Movimientos de Stock** - Entradas, salidas, ajustes, historial completo
- **Estadísticas** - Reportes, gráficos, exportación CSV
- **Configuración** - Negocio, categorías, métodos de pago, parámetros
- **Autenticación** - Email/password, recuperación, roles (admin/vendedor)
- **Responsive** - Funciona en desktop y móvil

## 🛠 Stack Tecnológico

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS (paleta personalizada)
- **Backend**: Supabase (PostgreSQL + Auth + Realtime)
- **Charts**: Recharts
- **Forms**: React Hook Form + Zod
- **Icons**: Lucide React
- **Notifications**: Sonner
- **Deploy**: Vercel

## 📋 Requisitos Previos

- Node.js 18+
- Cuenta en [Supabase](https://supabase.com)
- Cuenta en [Vercel](https://vercel.com) (para deploy)

## ⚙️ Instalación Local

### 1. Clonar e instalar dependencias

```bash
git clone <tu-repo>
cd la-chica-de-los-plumones
npm install
```

### 2. Configurar variables de entorno

```bash
cp .env.example .env
```

Edita `.env` con tus credenciales de Supabase:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-anonima
VITE_APP_NAME="La Chica de los Plumones"
VITE_APP_CURRENCY=ARS
VITE_APP_CURRENCY_SYMBOL=$
```

### 3. Configurar base de datos en Supabase

1. Crea un nuevo proyecto en [Supabase Dashboard](https://supabase.com/dashboard)
2. Ve a **SQL Editor** → **New Query**
3. Ejecuta las migraciones en orden:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_views_and_functions.sql`
   - `supabase/migrations/003_rls_policies.sql`
4. Ve a **Authentication** → **Settings** y habilita:
   - Email confirmations (opcional)
   - Email change confirmations

### 4. Iniciar desarrollo

```bash
npm run dev
```

La app estará en `http://localhost:3000`

## 🗄️ Estructura de Base de Datos

### Tablas Principales

| Tabla | Descripción |
|-------|-------------|
| `profiles` | Usuarios extendidos (rol, nombre, avatar) |
| `business_settings` | Configuración del negocio |
| `categories` | Categorías de productos |
| `brands` | Marcas |
| `suppliers` | Proveedores |
| `products` | Productos con stock, precios, costos |
| `product_cost_history` | Historial de costos para ganancias reales |
| `payment_methods` | Métodos de pago configurables |
| `sales` | Ventas (cabecera) |
| `sale_items` | Items de venta (con precio de costo histórico) |
| `purchases` | Compras a proveedores |
| `purchase_items` | Items de compra |
| `stock_movements` | Log completo de movimientos |

### Funciones RPC (Transacciones Atómicas)

- `create_sale()` - Crea venta + actualiza stock + registra movimiento
- `create_purchase()` - Registra compra pendiente
- `receive_purchase()` - Recibe compra + actualiza stock + actualiza costos
- `adjust_stock()` - Ajuste manual de stock
- `get_dashboard_stats()` - Stats para dashboard
- `get_sales_report()` - Reportes de ventas
- `get_top_products()` - Productos más vendidos

### Seguridad (RLS)

- Políticas por tabla según rol (admin/vendedor)
- Usuarios ven solo sus ventas
- Admins ven todo y gestionan catálogos
- Trigger automático para crear perfil al registrarse

## 🎨 Paleta de Colores

```css
Crema:  #FFF0CC  (fondo principal)
Rosa:   #F4A2B9  (acentos suaves)
Fucsia: #D41491  (primario, botones, links)
Amarillo: #F5B82E (advertencias, highlight)
Naranja: #F07816 (compras, acciones secundarias)
Blanco: #FFFFFF  (tarjetas, modales)
```

## 📁 Estructura del Proyecto

```
src/
├── components/
│   ├── ui/           # Componentes base (Button, Input, Modal, Table, etc.)
│   └── Layout.tsx    # Layout principal con sidebar
├── contexts/
│   └── AuthContext.tsx # Autenticación y perfil
├── integrations/
│   └── supabase/     # Cliente y tipos TypeScript
├── pages/            # Páginas principales
│   ├── DashboardPage.tsx
│   ├── ProductsPage.tsx
│   ├── SalesPage.tsx
│   ├── PurchasesPage.tsx
│   ├── SuppliersPage.tsx
│   ├── StockMovementsPage.tsx
│   ├── StatisticsPage.tsx
│   ├── SettingsPage.tsx
│   ├── LoginPage.tsx
│   └── ResetPasswordPage.tsx
├── utils/
│   └── formatters.ts # Formateo moneda, fechas, etc.
├── App.tsx           # Rutas principales
├── main.tsx          # Entry point
└── index.css         # Tailwind + estilos globales
```

## 🚀 Deploy en Vercel

### Opción A: Vercel CLI

```bash
npm i -g vercel
vercel login
vercel --prod
```

### Opción B: GitHub + Vercel Dashboard

1. Sube el código a GitHub
2. En Vercel Dashboard: **Add New Project** → Importa tu repo
3. Configura variables de entorno:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy automático

### Variables de entorno en Vercel

Ve a **Settings** → **Environment Variables** y agrega:

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | `https://tu-proyecto.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `tu-clave-anonima` |

## 🔐 Primer Usuario (Admin)

1. Registra un usuario normal desde `/login`
2. En Supabase Dashboard → **Table Editor** → `profiles`
3. Cambia `role` de `vendedor` a `admin` para ese usuario
4. Ahora puedes gestionar usuarios, categorías, métodos de pago, etc.

## 📱 Uso en Móvil

La app es completamente responsive:
- Sidebar colapsable en móvil
- POS optimizado para táctil
- Tablas con scroll horizontal
- Modales a pantalla completa

## 🐛 Solución de Problemas

### Error: "Las variables de entorno son requeridas"
- Verifica que `.env` existe y tiene las variables correctas
- Reinicia el servidor de desarrollo

### Error de CORS en Supabase
- En Supabase → **Authentication** → **URL Configuration**
- Agrega `http://localhost:3000` y tu dominio de Vercel a **Site URL** y **Redirect URLs**

### Build falla en Vercel
- Verifica que las variables de entorno están configuradas en Vercel
- Revisa los logs de build para errores de TypeScript

### Stock no se actualiza
- Verifica que las funciones RPC existen en Supabase (migración 002)
- Revisa políticas RLS en tabla `products`

## 📝 Scripts Disponibles

```bash
npm run dev      # Servidor desarrollo
npm run build    # Build producción
npm run preview  # Preview build local
npm run lint     # ESLint
```

## 📄 Licencia

Proyecto privado para **La Chica de los Plumones**. Todos los derechos reservados.

## 🤝 Soporte

Para dudas o problemas:
- Revisa la consola del navegador (F12)
- Verifica logs de Supabase en Dashboard → **Logs**
- Contacta al desarrollador

---

**Desarrollado con ❤️ para La Chica de los Plumones**