import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Card, CardBody } from '../components/ui/Card'
import { toast } from 'sonner'

const loginSchema = z.object({
  email: z.string().email('Ingresa un email válido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
})

type LoginForm = z.infer<typeof loginSchema>

export function LoginPage() {
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (data: LoginForm) => {
    setLoading(true)
    try {
      const { error } = await signIn(data.email, data.password)
      if (error) {
        toast.error(error.message)
      } else {
        toast.success('¡Bienvenido!')
        navigate('/')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-crema-50 p-4">
      <div className="w-full max-w-md">
        {/* Logo y título */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white shadow-soft mb-6">
            <img src="/preview.webp" alt="La Chica de los Plumones" className="w-16 h-16 object-cover rounded-xl" />
          </div>
          <h1 className="font-display text-3xl font-bold text-gray-900">La Chica de los Plumones</h1>
          <p className="text-rosa-600 mt-1">Sistema de Gestión Comercial</p>
          <p className="text-gray-500 mt-4">Inicia sesión para continuar</p>
        </div>

        {/* Formulario */}
        <Card className="shadow-card">
          <CardBody className="p-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <Input
                {...register('email')}
                type="email"
                label="Email"
                placeholder="tu@email.com"
                error={errors.email?.message}
                leftIcon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>}
                autoComplete="email"
                disabled={loading}
              />

              <div className="relative">
                <Input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  label="Contraseña"
                  placeholder="••••••••"
                  error={errors.password?.message}
                  leftIcon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-rosa-400 hover:text-fucsia-600"
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  }
                  autoComplete="current-password"
                  disabled={loading}
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-rosa-300 text-fucsia focus:ring-fucsia-200" />
                  <span className="text-sm text-gray-600">Recordarme</span>
                </label>
                <Link to="/reset-password" className="text-sm text-fucsia-600 hover:text-fucsia-700 font-medium">
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>

              <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Iniciar sesión'}
              </Button>
            </form>
          </CardBody>
        </Card>

        {/* Footer */}
        <div className="text-center mt-6 text-sm text-rosa-500">
          <p>¿No tienes cuenta? <Link to="/register" className="text-fucsia-600 hover:text-fucsia-700 font-medium">Regístrate</Link></p>
        </div>
      </div>
    </div>
  )
}