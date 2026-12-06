export default function TopBar() {
  return (
    <header className="h-10 flex items-center justify-between px-3 bg-[#161b22] border-b border-[#30363d] shrink-0 select-none">
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold tracking-wide text-[#c9d1d9]">IHE</span>
        <span className="text-xs text-[#8b949e] font-mono">harness-engineering-series</span>
      </div>

      <div className="flex items-center gap-3">
        {/* Model selector placeholder */}
        <div className="flex items-center gap-1.5 bg-[#0d1117] border border-[#30363d] rounded px-2 py-0.5 text-xs text-[#8b949e] cursor-default">
          <span className="text-[#58a6ff]">model</span>
          <span>claude-opus-4</span>
          <svg className="w-3 h-3" viewBox="0 0 12 12" fill="currentColor">
            <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
          </svg>
        </div>

        {/* Cost meter placeholder */}
        <div className="flex items-center gap-1.5 bg-[#0d1117] border border-[#30363d] rounded px-2 py-0.5 text-xs text-[#8b949e] font-mono cursor-default">
          <span className="text-[#3fb950]">$</span>
          <span>0.00</span>
          <span className="text-[#30363d]">/</span>
          <span>0.00k tok</span>
        </div>
      </div>
    </header>
  )
}
