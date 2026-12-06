import { useState } from 'react'
import DiffCard from './DiffCard'

interface Message {
  id: string
  role: 'user' | 'agent'
  content: string | React.ReactNode
  timestamp: string
}

const MOCK_DIFF_LINES = [
  { type: 'context' as const, content: 'export default function App() {' },
  { type: 'remove' as const, content: '  return <div>Hello world</div>' },
  { type: 'add' as const, content: '  return (' },
  { type: 'add' as const, content: '    <div className="h-screen flex flex-col bg-[#0d1117]">' },
  { type: 'add' as const, content: '      <TopBar />' },
  { type: 'add' as const, content: '      <main className="flex flex-1 overflow-hidden">' },
  { type: 'add' as const, content: '        <LeftSidebar />' },
  { type: 'add' as const, content: '        <ChatArea />' },
  { type: 'add' as const, content: '      </main>' },
  { type: 'add' as const, content: '    </div>' },
  { type: 'add' as const, content: '  )' },
  { type: 'context' as const, content: '}' },
]

const MOCK_MESSAGES: Message[] = [
  {
    id: 'm1',
    role: 'user',
    content: 'Build the 4-panel shell layout. Dark theme, VS Code feel. Left sidebar 240px, right sidebar 300px collapsible, bottom bar 200px collapsible.',
    timestamp: '10:01',
  },
  {
    id: 'm2',
    role: 'agent',
    content: (
      <div className="space-y-3">
        <p>Building the shell now. I will create five components: TopBar, LeftSidebar, ChatArea, RightSidebar, BottomBar. The layout uses CSS flex with fixed widths for the sidebars and a flex-1 main area.</p>
        <DiffCard
          filename="src/App.tsx"
          lines={MOCK_DIFF_LINES}
          linkPath="/src/App.tsx"
        />
        <p className="text-[#8b949e]">Committed as <code className="bg-[#161b22] px-1 rounded">feat: 4-panel shell layout</code>.</p>
      </div>
    ),
    timestamp: '10:02',
  },
  {
    id: 'm3',
    role: 'user',
    content: 'Looks good. Now add the file explorer. It should read the harness-engineering-series directory via a local Express server.',
    timestamp: '10:03',
  },
]

export default function ChatArea() {
  const [input, setInput] = useState('')

  return (
    <main className="flex-1 flex flex-col overflow-hidden bg-[#0d1117]">
      {/* Transcript */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {MOCK_MESSAGES.map(msg => (
          <div key={msg.id} className="flex gap-3">
            {/* Avatar */}
            <div className={`w-6 h-6 rounded flex items-center justify-center text-[10px] shrink-0 mt-0.5 font-bold ${
              msg.role === 'user'
                ? 'bg-[#1f6feb] text-white'
                : 'bg-[#238636] text-white'
            }`}>
              {msg.role === 'user' ? 'U' : 'A'}
            </div>

            {/* Bubble */}
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-xs font-semibold text-[#c9d1d9]">
                  {msg.role === 'user' ? 'You' : 'IHE Agent'}
                </span>
                <span className="text-[10px] text-[#8b949e] font-mono">{msg.timestamp}</span>
              </div>
              <div className="text-sm text-[#c9d1d9] leading-relaxed">
                {msg.content}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Composer */}
      <div className="border-t border-[#30363d] p-3">
        <div className="flex gap-2 items-end bg-[#161b22] border border-[#30363d] rounded-lg p-2">
          <textarea
            className="flex-1 bg-transparent text-sm text-[#c9d1d9] placeholder-[#8b949e] resize-none outline-none font-mono min-h-[2rem] max-h-32"
            placeholder="Message IHE..."
            rows={1}
            value={input}
            onChange={e => setInput(e.target.value)}
          />
          <button
            className="shrink-0 bg-[#238636] hover:bg-[#2ea043] disabled:opacity-40 text-white text-xs px-3 py-1.5 rounded transition-colors"
            disabled={input.trim().length === 0}
          >
            Send
          </button>
        </div>
        <div className="mt-1 px-1 text-[10px] text-[#8b949e] font-mono">
          harness: kiro-crew / claude-opus-4
        </div>
      </div>
    </main>
  )
}
