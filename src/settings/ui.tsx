const sectionLabelCls = 'text-xs font-bold text-[#11999e] uppercase tracking-widest block'

/** A titled block within a tab. */
export function SectionCard({ title, children, action, isDark }: { title: string; children: React.ReactNode; action?: React.ReactNode; isDark: boolean }) {
  return (
    <div className={`rounded-xl border shadow-sm p-4 transition-colors ${isDark ? 'bg-[#1a3538]/40 border-[#11999e]/15' : 'bg-white/60 border-[#11999e]/10'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-1 h-4 rounded-full bg-[#11999e]" />
          <span className={sectionLabelCls}>{title}</span>
        </div>
        {action}
      </div>
      {children}
    </div>
  )
}

/** An on/off switch. */
export function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-[1.375rem] rounded-full transition-colors duration-200 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-[#11999e]/40 focus:ring-offset-1 ${checked ? 'bg-[#11999e]' : 'bg-[#3c3c3c]/20'}`}
    >
      <span className={`absolute top-[3px] left-[3px] w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-200 ${checked ? 'translate-x-[18px]' : 'translate-x-0'}`} />
    </button>
  )
}
