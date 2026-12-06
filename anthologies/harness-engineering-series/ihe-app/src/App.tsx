import { useState } from 'react'
import TopBar from './components/TopBar'
import LeftSidebar from './components/LeftSidebar'
import ChatArea from './components/ChatArea'
import RightSidebar from './components/RightSidebar'
import BottomBar from './components/BottomBar'

export default function App() {
  const [rightOpen, setRightOpen] = useState(true)
  const [bottomOpen, setBottomOpen] = useState(true)
  const [selectedFile, setSelectedFile] = useState<string | null>(null)

  return (
    <div className="h-screen flex flex-col bg-[#0d1117] text-[#c9d1d9] overflow-hidden">
      <TopBar />

      <div className="flex flex-1 overflow-hidden">
        <LeftSidebar onSelectFile={setSelectedFile} />

        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="flex flex-1 overflow-hidden">
            <ChatArea />
            {rightOpen && <RightSidebar onClose={() => setRightOpen(false)} />}
          </div>

          {bottomOpen && <BottomBar onClose={() => setBottomOpen(false)} />}
        </div>
      </div>

      {/* Status bar */}
      <div className="h-6 flex items-center px-3 bg-[#161b22] border-t border-[#30363d] text-[10px] font-mono text-[#8b949e] shrink-0">
        {selectedFile ? (
          <span className="text-[#58a6ff] truncate">{selectedFile}</span>
        ) : (
          <span>Click a file in the explorer to see its path</span>
        )}
      </div>

      {!rightOpen && (
        <button
          onClick={() => setRightOpen(true)}
          className="fixed right-0 top-1/2 -translate-y-1/2 bg-[#161b22] border border-[#30363d] text-[#8b949e] text-xs px-1 py-3 rounded-l hover:text-[#c9d1d9] hover:bg-[#1f2937]"
          title="Open task tracker"
        >
          Tasks
        </button>
      )}

      {!bottomOpen && (
        <button
          onClick={() => setBottomOpen(true)}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#161b22] border border-[#30363d] text-[#8b949e] text-xs px-3 py-1 rounded-t hover:text-[#c9d1d9] hover:bg-[#1f2937]"
          title="Open verification panel"
        >
          Verification
        </button>
      )}
    </div>
  )
}
