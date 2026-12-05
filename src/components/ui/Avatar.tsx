import { HTMLAttributes, forwardRef } from 'react'
import { User } from 'lucide-react'

interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  src?: string | null
  alt?: string
  name?: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  shape?: 'circle' | 'square'
}

const sizeClasses = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-12 h-12 text-lg',
  xl: 'w-16 h-16 text-xl',
}

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  ({ className = '', src, alt, name, size = 'md', shape = 'circle', ...props }, ref) => {
    const initials = name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)

    const bgColors = [
      'bg-fucsia-100 text-fucsia-700',
      'bg-rosa-100 text-rosa-700',
      'bg-amarillo-100 text-amarillo-700',
      'bg-naranja-100 text-naranja-700',
      'bg-green-100 text-green-700',
      'bg-blue-100 text-blue-700',
      'bg-purple-100 text-purple-700',
    ]

    const colorIndex = name ? name.charCodeAt(0) % bgColors.length : 0

    return (
      <div
        ref={ref}
        className={`inline-flex items-center justify-center font-medium rounded-${shape === 'circle' ? 'full' : 'xl'} overflow-hidden ${sizeClasses[size]} ${className}`}
        {...props}
      >
        {src ? (
          <img src={src} alt={alt || name || 'Avatar'} className="w-full h-full object-cover" />
        ) : (
          <div className={`w-full h-full flex items-center justify-center ${bgColors[colorIndex]}`}>
            {initials ? <span>{initials}</span> : <User className="w-1/2 h-1/2" />}
          </div>
        )}
      </div>
    )
  }
)

Avatar.displayName = 'Avatar'

export function AvatarGroup({ avatars, max = 5, size = 'md', className = '' }: {
  avatars: { src?: string; name: string }[]
  max?: number
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}) {
  const visible = avatars.slice(0, max)
  const remaining = avatars.length - max

  return (
    <div className={`flex -space-x-2 ${className}`}>
      {visible.map((avatar, index) => (
        <Avatar key={index} {...avatar} size={size} className="border-2 border-white" />
      ))}
      {remaining > 0 && (
        <Avatar
          size={size}
          className="border-2 border-white bg-rosa-100 text-rosa-700"
          name={`+${remaining}`}
        />
      )}
    </div>
  )
}