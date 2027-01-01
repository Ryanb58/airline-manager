import { useEffect, useRef, type ReactNode } from 'react'
import { ChevronLeft, X } from 'lucide-react'
import { money, useUI } from './ui'

export function Sheet({
  title,
  onBack,
  dismiss,
  collapse = dismiss,
  children,
}: {
  title: string
  onBack?: () => void
  dismiss: () => void
  collapse?: () => void
  children: ReactNode
}) {
  const { s, v } = useUI(),
    start = useRef(0),
    ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true })
  }, [v])
  return (
    <div className="veil" onClick={collapse}>
      <section
        role="dialog"
        aria-label={title}
        aria-modal={true}
        ref={ref}
        tabIndex={-1}
        className={`sheet page-${v.page}`}
        onClick={(e) => e.stopPropagation()}
      >
        <header
          onTouchStart={(e) => (start.current = e.touches[0].clientY)}
          onTouchEnd={(e) => {
            if (e.changedTouches[0].clientY - start.current > 55) collapse()
          }}
        >
          {onBack && (
            <button className="round" aria-label="Back" onClick={onBack}>
              <ChevronLeft />
            </button>
          )}
          <h2>{title}</h2>
          <span className="balance">{money(s.cash)}</span>
          <button className="round" aria-label="Close" onClick={dismiss}>
            <X />
          </button>
        </header>
        <div className="scroll">{children}</div>
      </section>
    </div>
  )
}
