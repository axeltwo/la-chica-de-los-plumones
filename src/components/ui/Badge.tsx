import { HTMLAttributes, forwardRef } from 'react'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'rosa' | 'naranja' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  dot?: boolean
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className = '', variant = 'primary', size = 'md', dot = false, children, ...props }, ref) => {
    const variantClasses = {
      primary: 'badge-primary',
      success: 'badge-success',
      warning: 'badge-warning',
      danger: 'badge-danger',
      info: 'badge-info',
      rosa: 'badge-rosa',
      naranja: 'badge-naranja',
      outline: 'badge border border-current bg-transparent',
    }
    const sizeClasses = {
      sm: 'px-2 py-0.5 text-xs',
      md: 'px-2.5 py-0.5 text-xs',
      lg: 'px-3 py-1 text-sm',
    }

    return (
      <span
        ref={ref}
        className={`inline-flex items-center gap-1.5 rounded-full font-medium ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
        {...props}
      >
        {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
        {children}
      </span>
    )
  }
)

Badge.displayName = 'Badge'

export function StockBadge({ stock, minStock, trackStock = true }: { stock: number; minStock: number; trackStock?: boolean }) {
  if (!trackStock) return <Badge variant="info" dot>Sin control</Badge>
  if (stock <= 0) return <Badge variant="danger" dot>Agotado</Badge>
  if (stock <= minStock) return <Badge variant="warning" dot>Stock bajo</Badge>
  return <Badge variant="success" dot>En stock</Badge>
}