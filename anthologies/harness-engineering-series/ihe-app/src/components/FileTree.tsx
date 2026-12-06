import { useState, useEffect, useCallback } from 'react'

interface FileEntry {
  name: string
  path: string
  type: 'dir' | 'file'
}

interface DirNode {
  path: string
  items: FileEntry[]
  loading: boolean
  error: string | null
  open: boolean
}

type DirMap = Record<string, DirNode>

const FILE_EXT_ICONS: Record<string, string> = {
  ts: '📘',
  tsx: '⚛',
  js: '📒',
  jsx: '⚛',
  json: '📋',
  md: '📄',
  css: '🎨',
  html: '🌐',
  svg: '🖼',
  png: '🖼',
  jpg: '🖼',
  mjs: '📒',
  cjs: '📒',
  lock: '🔒',
  gitignore: '👁',
}

function fileIcon(name: string): string {
  const parts = name.split('.')
  const ext = parts.length > 1 ? parts[parts.length - 1].toLowerCase() : ''
  return FILE_EXT_ICONS[ext] ?? '📄'
}

interface Props {
  onSelectFile: (path: string) => void
}

async function fetchDir(dirPath: string): Promise<FileEntry[]> {
  const url = `/api/files?path=${encodeURIComponent(dirPath)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  const data = await res.json() as { items: FileEntry[] }
  return data.items
}

export default function FileTree({ onSelectFile }: Props) {
  const [dirs, setDirs] = useState<DirMap>({})
  const [rootPath, setRootPath] = useState<string | null>(null)

  // Load root on mount
  useEffect(() => {
    fetch('/api/files')
      .then(r => r.json())
      .then((data: { path: string; items: FileEntry[] }) => {
        setRootPath(data.path)
        setDirs({
          [data.path]: {
            path: data.path,
            items: data.items,
            loading: false,
            error: null,
            open: true,
          },
        })
      })
      .catch(err => {
        console.error('FileTree root load failed:', err)
      })
  }, [])

  const toggleDir = useCallback(async (dirPath: string) => {
    setDirs(prev => {
      const node = prev[dirPath]
      if (!node) return prev
      // If already has items, just toggle open
      if (node.items.length > 0 || node.error) {
        return { ...prev, [dirPath]: { ...node, open: !node.open } }
      }
      // Need to load
      return { ...prev, [dirPath]: { ...node, open: true, loading: true } }
    })

    const node = dirs[dirPath]
    if (!node || node.items.length > 0 || node.error) return

    try {
      const items = await fetchDir(dirPath)
      setDirs(prev => ({
        ...prev,
        [dirPath]: { ...prev[dirPath], items, loading: false },
      }))
    } catch (err) {
      setDirs(prev => ({
        ...prev,
        [dirPath]: { ...prev[dirPath], loading: false, error: String(err) },
      }))
    }
  }, [dirs])

  const ensureDir = useCallback((dirPath: string) => {
    setDirs(prev => {
      if (prev[dirPath]) return prev
      return {
        ...prev,
        [dirPath]: { path: dirPath, items: [], loading: false, error: null, open: false },
      }
    })
  }, [])

  if (!rootPath) {
    return (
      <div className="p-3 text-xs text-[#8b949e] font-mono">
        <span className="animate-pulse">Loading...</span>
        <div className="mt-1 text-[#30363d] text-[10px]">
          Start the file server: npm run server
        </div>
      </div>
    )
  }

  return (
    <div className="text-xs font-mono select-none">
      <TreeDir
        path={rootPath}
        depth={0}
        dirs={dirs}
        onToggleDir={(p) => { ensureDir(p); void toggleDir(p) }}
        onSelectFile={onSelectFile}
      />
    </div>
  )
}

interface TreeDirProps {
  path: string
  depth: number
  dirs: DirMap
  onToggleDir: (path: string) => void
  onSelectFile: (path: string) => void
}

function TreeDir({ path, depth, dirs, onToggleDir, onSelectFile }: TreeDirProps) {
  const node = dirs[path]
  if (!node) return null

  const dirName = path.split(/[\\/]/).pop() ?? path

  return (
    <div>
      <button
        className="w-full flex items-center gap-1 px-2 py-0.5 text-left hover:bg-[#1f2937] transition-colors text-[#c9d1d9]"
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => onToggleDir(path)}
      >
        <span className="text-[10px] text-[#8b949e] w-3 inline-block shrink-0">
          {node.loading ? '~' : node.open ? 'v' : '>'}
        </span>
        <span className="mr-1">📂</span>
        <span className="truncate">{dirName}</span>
      </button>

      {node.open && !node.loading && (
        <div>
          {node.error && (
            <div className="text-[#f85149] px-3 py-0.5" style={{ paddingLeft: `${depth * 12 + 20}px` }}>
              {node.error}
            </div>
          )}
          {node.items.map(item =>
            item.type === 'dir' ? (
              <TreeDir
                key={item.path}
                path={item.path}
                depth={depth + 1}
                dirs={dirs}
                onToggleDir={(p) => {
                  if (!dirs[p]) {
                    onToggleDir(p)
                  } else {
                    onToggleDir(p)
                  }
                }}
                onSelectFile={onSelectFile}
              />
            ) : (
              <button
                key={item.path}
                className="w-full flex items-center gap-1 px-2 py-0.5 text-left hover:bg-[#1f2937] transition-colors text-[#8b949e] hover:text-[#c9d1d9]"
                style={{ paddingLeft: `${(depth + 1) * 12 + 8}px` }}
                onClick={() => onSelectFile(item.path)}
              >
                <span className="w-3 inline-block shrink-0" />
                <span className="mr-1">{fileIcon(item.name)}</span>
                <span className="truncate">{item.name}</span>
              </button>
            )
          )}
        </div>
      )}
    </div>
  )
}
