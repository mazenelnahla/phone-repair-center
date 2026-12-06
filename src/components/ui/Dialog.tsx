
import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
type Props = { open: boolean, onOpenChange: (open:boolean)=>void, children: React.ReactNode, className?: string, ariaLabel?: string }
export function Dialog({ open, onOpenChange, children, className = '', ariaLabel }: Props) {
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent){ if (e.key === 'Escape') onOpenChange(false) }
    document.addEventListener('keydown', onKey); return () => document.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px]" onClick={() => onOpenChange(false)} />
      <div role={ariaLabel ? "dialog" : undefined} aria-modal={ariaLabel ? true : undefined} aria-label={ariaLabel} className={`relative z-10 w-full max-w-lg rounded-xl bg-slate-900 light:bg-white border border-white/15 light:border-slate-300 p-6 text-slate-100 light:text-slate-900 ${ariaLabel ? "max-h-[90dvh] overflow-y-auto" : ""} ${className}`.trim()}>{children}</div>
    </div>,
    document.body
  )
}
export function DialogHeader({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`mb-4 ${className}`.trim()}>{children}</div>
}
export function DialogTitle({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`text-xl font-bold text-white light:text-slate-900 ${className}`.trim()}>{children}</h2>
}
export function DialogDescription({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <p className={`text-sm text-slate-400 light:text-slate-600 mt-1 ${className}`.trim()}>{children}</p>
}
export default Dialog
