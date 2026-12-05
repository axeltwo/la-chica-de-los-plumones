import { useState, useRef, useEffect, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown } from 'lucide-react'

export interface DropdownItem {
  label: string
  onClick: () => void
  icon?: ReactNode
  disabled?: boolean
  danger?: boolean
  divider?: boolean
}

interface DropdownProps {
  trigger: ReactNode
  items: DropdownItem[]
  align?: 'left' | 'right'
}

export function Dropdown({ trigger, items, align = 'right' }: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
          triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleItemClick = (item: DropdownItem) => {
    if (!item.disabled && !item.divider) {
      item.onClick()
      setIsOpen(false)
    }
  }

  if (!isOpen) {
    return (
      <div className="relative inline-block">
        <button ref={triggerRef} onClick={() => setIsOpen(true)} className="flex items-center gap-1" aria-haspopup="true" aria-expanded="false">
          {trigger}
          <ChevronDown className="w-4 h-4 text-rosa-500" />
        </button>
      </div>
    )
  }

  return (
    <div className="relative inline-block">
      <button ref={triggerRef} onClick={() => setIsOpen(false)} className="flex items-center gap-1" aria-haspopup="true" aria-expanded="true">
        {trigger}
        <ChevronDown className="w-4 h-4 text-rosa-500 rotate-180" />
      </button>

      {createPortal(
        <div
          ref={dropdownRef}
          className={`dropdown ${align === 'right' ? 'right-0' : 'left-0'}`}
          role="menu"
          aria-orientation="vertical"
        >
          {items.map((item, index) => (
            item.divider ? (
              <div key={index} className="dropdown-divider" role="separator" />
            ) : (
              <button
                key={index}
                onClick={() => handleItemClick(item)}
                disabled={item.disabled}
                className={`dropdown-item w-full text-left ${item.danger ? 'text-red-600 hover:bg-red-50' : ''} ${item.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                role="menuitem"
              >
                {item.icon && <span className="w-4 h-4">{item.icon}</span>}
                {item.label}
              </button>
            )
          ))}
        </div>,
        document.body
      )}
    </div>
  )
}