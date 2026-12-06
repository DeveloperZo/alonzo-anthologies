const NAV_ICONS = [
  { label: 'Explorer', icon: '📁', active: true },
  { label: 'Search', icon: '🔍', active: false },
  { label: 'Git', icon: '🌿', active: false },
  { label: 'Context', icon: '🧩', active: false },
]

export default function LeftSidebar() {
  return (
    <aside className="w-60 flex shrink-0 border-r border-[#30363d] bg-[#0d1117] overflow-hidden">
      {/* Icon rail */}
      <nav className="w-10 flex flex-col items-center pt-2 gap-1 border-r border-[#30363d] bg-[#161b22]">
        {NAV_ICONS.map((item) => (
          <button
            key={item.label}
            title={item.label}
            className={`w-8 h-8 flex items-center justify-center rounded text-sm transition-colors ${
              item.active
                ? 'bg-[#1f2937] text-[#c9d1d9]'
                : 'text-[#8b949e] hover:text-[#c9d1d9] hover:bg-[#1f2937]'
            }`}
          >
            {item.icon}
          </button>
        ))}
      </nav>

      {/* Explorer panel placeholder */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="px-3 py-2 text-xs font-semibold uppercase tracking-widest text-[#8b949e] border-b border-[#30363d]">
          Explorer
        </div>
        <div className="flex-1 p-3 text-xs text-[#8b949e] font-mono leading-relaxed">
          <p className="text-[#30363d] italic">File tree loads in step 3</p>
        </div>
      </div>
    </aside>
  )
}
