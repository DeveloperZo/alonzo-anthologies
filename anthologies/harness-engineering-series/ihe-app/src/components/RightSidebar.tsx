interface Props {
  onClose: () => void
}

const TASK_PLACEHOLDER = [
  { id: 'T-001', title: 'Scaffold IHE app', status: 'done' },
  { id: 'T-002', title: '4-panel shell layout', status: 'active' },
  { id: 'T-003', title: 'File explorer panel', status: 'pending' },
  { id: 'T-004', title: 'Chat transcript area', status: 'pending' },
]

const STATUS_COLORS: Record<string, string> = {
  done: 'text-[#3fb950]',
  active: 'text-[#58a6ff]',
  pending: 'text-[#8b949e]',
}

const STATUS_DOTS: Record<string, string> = {
  done: 'bg-[#3fb950]',
  active: 'bg-[#58a6ff]',
  pending: 'bg-[#30363d]',
}

export default function RightSidebar({ onClose }: Props) {
  return (
    <aside className="w-[300px] shrink-0 flex flex-col border-l border-[#30363d] bg-[#0d1117] overflow-hidden">
      <div className="h-9 flex items-center justify-between px-3 border-b border-[#30363d] bg-[#161b22]">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#8b949e]">
          Tasks
        </span>
        <button
          onClick={onClose}
          className="text-[#8b949e] hover:text-[#c9d1d9] text-sm leading-none"
          title="Collapse task tracker"
        >
          ×
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {TASK_PLACEHOLDER.map((task) => (
          <div
            key={task.id}
            className="flex items-center gap-2 px-2 py-2 rounded hover:bg-[#161b22] cursor-default"
          >
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOTS[task.status]}`} />
            <span className="text-xs font-mono text-[#8b949e]">{task.id}</span>
            <span className={`text-xs flex-1 truncate ${STATUS_COLORS[task.status]}`}>
              {task.title}
            </span>
          </div>
        ))}
      </div>

      <div className="border-t border-[#30363d] p-2">
        <button className="w-full text-xs text-[#8b949e] hover:text-[#c9d1d9] py-1.5 border border-dashed border-[#30363d] rounded hover:border-[#8b949e] transition-colors">
          + New task
        </button>
      </div>
    </aside>
  )
}
