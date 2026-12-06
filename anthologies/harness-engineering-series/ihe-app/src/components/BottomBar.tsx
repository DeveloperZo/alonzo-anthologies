interface Props {
  onClose: () => void
}

const CRITERIA_PLACEHOLDER = [
  { id: 'V-01', label: 'npm run dev starts with no errors', result: 'pass' },
  { id: 'V-02', label: '4-panel layout renders at 1440px', result: 'pass' },
  { id: 'V-03', label: 'File explorer shows directory tree', result: 'pending' },
  { id: 'V-04', label: 'Chat shows mock transcript + diff card', result: 'pending' },
]

const RESULT_COLORS: Record<string, string> = {
  pass: 'text-[#3fb950]',
  fail: 'text-[#f85149]',
  pending: 'text-[#8b949e]',
}

const RESULT_LABELS: Record<string, string> = {
  pass: 'pass',
  fail: 'fail',
  pending: '...',
}

export default function BottomBar({ onClose }: Props) {
  return (
    <div className="h-[200px] shrink-0 flex flex-col border-t border-[#30363d] bg-[#0d1117]">
      <div className="h-9 flex items-center justify-between px-3 border-b border-[#30363d] bg-[#161b22]">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#8b949e]">
          Verification
        </span>
        <div className="flex items-center gap-3">
          <button className="text-xs text-[#8b949e] hover:text-[#c9d1d9] font-mono">
            Run all
          </button>
          <button
            onClick={onClose}
            className="text-[#8b949e] hover:text-[#c9d1d9] text-sm leading-none"
            title="Collapse verification panel"
          >
            ×
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1 font-mono">
        {CRITERIA_PLACEHOLDER.map((item) => (
          <div key={item.id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[#161b22] text-xs">
            <span className={`w-10 shrink-0 ${RESULT_COLORS[item.result]}`}>
              [{RESULT_LABELS[item.result]}]
            </span>
            <span className="text-[#8b949e]">{item.id}</span>
            <span className="text-[#c9d1d9] flex-1">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
