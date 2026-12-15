import { useRef, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'

/** A button that opens the file picker. */
export function FilePickButton({
  onPick,
  accept,
  multiple,
  disabled,
  variant = 'outline',
  size = 'sm',
  children,
}: {
  onPick: (files: File[]) => void
  accept?: string
  multiple?: boolean
  disabled?: boolean
  variant?: 'outline' | 'ghost' | 'secondary'
  size?: 'sm' | 'default' | 'xs'
  children: ReactNode
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = ''
          if (files.length) onPick(files)
        }}
      />
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        {children}
      </Button>
    </>
  )
}
