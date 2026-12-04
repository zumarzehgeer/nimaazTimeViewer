/** Class names that follow the Settings window's light or dark theme. */
export function settingsStyles(d: boolean) {
  return {
    d,
    modalBg: d ? 'bg-[#132628] border-[#11999e]/15' : 'bg-[#FFF8F0] border-[#11999e]/10',
    sidebarBg: d ? 'bg-[#0d1e20] border-[#11999e]/15' : 'bg-[#FFF3E8] border-[#11999e]/10',
    footerBg: d ? 'bg-[#0d1e20] border-[#11999e]/15' : 'bg-[#FFF3E8] border-[#11999e]/10',
    inputCls: `w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#11999e]/40 focus:border-[#11999e]/50 transition-colors ${
      d ? 'border-[#11999e]/25 bg-[#0d1e20]/80 text-[#f0ebe0] placeholder-[#7ba8ac]'
        : 'border-[#11999e]/20 bg-white/70 text-[#3c3c3c] placeholder-[#3c3c3c]/40'
    }`,
    subLabelCls: `text-xs font-semibold uppercase tracking-wide mb-1.5 block ${d ? 'text-[#7ba8ac]' : 'text-[#3c3c3c]/60'}`,
    mutedText: d ? 'text-[#7ba8ac]' : 'text-[#3c3c3c]/40',
    bodyText: d ? 'text-[#f0ebe0]' : 'text-[#3c3c3c]',
    rowBg: d ? 'bg-[#0d1e20] border-[#11999e]/15' : 'bg-[#FFF8F0] border-[#11999e]/10',
    inlineInput: `px-2 py-1 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-[#11999e]/30 transition-colors ${
      d ? 'border-[#11999e]/20 bg-[#132628] text-[#f0ebe0]'
        : 'border-[#11999e]/20 bg-white text-[#3c3c3c]'
    }`,
  }
}

export type SettingsStyles = ReturnType<typeof settingsStyles>
