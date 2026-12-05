const sectionLabelCls = 'text-xs font-bold text-accent-ink uppercase tracking-widest block'

/** A titled block within a tab. */
export function SectionCard({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-1 h-4 rounded-full bg-brand" />
          <span className={sectionLabelCls}>{title}</span>
        </div>
        {action}
      </div>
      {children}
    </div>
  )
}

/** An on/off switch. */
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-[1.375rem] rounded-full transition-colors duration-200 flex-shrink-0 ${checked ? 'bg-brand' : 'bg-off'}`}
    >
      <span className={`absolute top-[3px] left-[3px] w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ${checked ? 'translate-x-[18px]' : 'translate-x-0'}`} />
    </button>
  )
}
