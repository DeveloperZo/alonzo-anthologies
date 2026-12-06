import { useState } from 'react'
import FileTree from './FileTree'

const NAV_ICONS = [
  { label: 'Explorer', icon: '📁', active: true },
  { label: 'Search', icon: '🔍', active: false },
  { label: 'Git', icon: '🌿', active: false },
  { label: 'Context', icon: '🧩', active: false },
]

interface Props {
  onSelectFile: (path: string) => void
}

export default function LeftSidebar({ onSelectFile }: Props) {
  const [activeNav, setActiveNav] = useState('Explorer')

  return (
    <aside className="w-60 flex shrink-0 border-r border-[#30363d] bg-[#0d1117] overflow-hidden">
      {/* Icon rail */}
      <nav className="w-10 flex flex-col items-center pt-2 gap-1 border-r border-[#30363d] bg-[#161b22]">
        {NAV_ICONS.map((item) => (
          <button
            key={item.label}
            title={item.label}
            onClick={() => setActiveNav(item.label)}
            className={`w-8 h-8 flex items-center justify-center rounded text-sm transition-colors ${
              activeNav === item.label
                ? 'bg-[#1f2937] text-[#c9d1d9]'
                : 'text-[#8b949e] hover:text-[#c9d1d9] hover:bg-[#1f2937]'
            }`}
          >
            {item.icon}
          </button>
        ))}
      </nav>

      {/* Explorer panel */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="px-3 py-2 text-xs font-semibold uppercase tracking-widest text-[#8b949e] border-b border-[#30363d] shrink-0">
          {activeNav}
        </div>
        {activeNav === 'Explorer' ? (
          <div className="flex-1 overflow-y-auto">
            <FileTree onSelectFile={onSelectFile} />
          </div>
        ) : (
          <div className="flex-1 p-3 text-xs text-[#8b949e] italic">
            Coming in a later step
          </div>
        )}
      </div>
    </aside>
  )
}
