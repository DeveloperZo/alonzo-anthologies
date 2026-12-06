import { useState } from 'react'

interface DiffLine {
  type: 'add' | 'remove' | 'context'
  content: string
}

interface Props {
  filename: string
  lines: DiffLine[]
  linkPath?: string
}

function lineClass(type: DiffLine['type']): string {
  switch (type) {
    case 'add': return 'bg-[#0d2818] text-[#3fb950]'
    case 'remove': return 'bg-[#2d1215] text-[#f85149]'
    case 'context': return 'text-[#8b949e]'
  }
}

function linePrefix(type: DiffLine['type']): string {
  switch (type) {
    case 'add': return '+'
    case 'remove': return '-'
    case 'context': return ' '
  }
}

export default function DiffCard({ filename, lines, linkPath }: Props) {
  const [open, setOpen] = useState(false)

  const adds = lines.filter(l => l.type === 'add').length
  const removes = lines.filter(l => l.type === 'remove').length

  return (
    <div className="border border-[#30363d] rounded overflow-hidden text-xs font-mono">
      {/* Header row */}
      <button
        className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-[#161b22] hover:bg-[#1f2937] transition-colors text-left"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[#8b949e] shrink-0">{open ? 'v' : '>'}</span>
          <span className="text-[#58a6ff] truncate">{filename}</span>
          {linkPath && (
            <span className="text-[#30363d] hidden">{linkPath}</span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[#3fb950]">+{adds}</span>
          <span className="text-[#f85149]">-{removes}</span>
        </div>
      </button>

      {/* Diff body */}
      {open && (
        <div className="overflow-x-auto">
          {lines.map((line, i) => (
            <div key={i} className={`flex px-3 py-0.5 ${lineClass(line.type)}`}>
              <span className="w-4 shrink-0 select-none">{linePrefix(line.type)}</span>
              <span className="whitespace-pre">{line.content}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
