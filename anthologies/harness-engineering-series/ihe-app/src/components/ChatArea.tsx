export default function ChatArea() {
  return (
    <main className="flex-1 flex flex-col overflow-hidden bg-[#0d1117]">
      {/* Transcript */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="text-xs text-[#8b949e] text-center mb-4 font-mono">
          Chat transcript loads in step 4
        </div>
      </div>

      {/* Composer */}
      <div className="border-t border-[#30363d] p-3">
        <div className="flex gap-2 items-end bg-[#161b22] border border-[#30363d] rounded-lg p-2">
          <textarea
            className="flex-1 bg-transparent text-sm text-[#c9d1d9] placeholder-[#8b949e] resize-none outline-none font-mono min-h-[2rem] max-h-32"
            placeholder="Message IHE..."
            rows={1}
            readOnly
          />
          <button className="shrink-0 bg-[#238636] hover:bg-[#2ea043] text-white text-xs px-3 py-1.5 rounded transition-colors">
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
