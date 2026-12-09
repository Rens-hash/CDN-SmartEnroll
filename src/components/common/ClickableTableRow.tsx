import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'

interface ClickableTableRowProps {
  children: ReactNode
  onOpen: () => void
  ariaLabel: string
  className?: string
}

export const ClickableTableRow = ({
  children,
  onOpen,
  ariaLabel,
  className = '',
}: ClickableTableRowProps) => {
  const handleClick = (event: MouseEvent<HTMLTableRowElement>) => {
    if (event.target instanceof Element && event.target.closest('button, a, input, select, textarea')) {
      return
    }

    onOpen()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTableRowElement>) => {
    if (
      event.target !== event.currentTarget ||
      (event.key !== 'Enter' && event.key !== ' ')
    ) {
      return
    }

    event.preventDefault()
    onOpen()
  }

  return (
    <tr
      tabIndex={0}
      aria-label={ariaLabel}
      className={`cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600 ${className}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {children}
    </tr>
  )
}
