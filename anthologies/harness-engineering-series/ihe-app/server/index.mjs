// Local dev file server -- exposes GET /api/files?path=<dir>
// Returns a flat directory listing for the requested path.
// Restricted to paths under the harness-engineering-series root.

import express from 'express'
import cors from 'cors'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Default root: the harness-engineering-series folder
const SERIES_ROOT = path.resolve(__dirname, '..', '..', '..')

const app = express()
app.use(cors())

app.get('/api/files', (req, res) => {
  const rawPath = req.query.path
  const targetPath = typeof rawPath === 'string'
    ? path.resolve(rawPath)
    : SERIES_ROOT

  // Safety: only serve paths under SERIES_ROOT
  if (!targetPath.startsWith(SERIES_ROOT)) {
    res.status(403).json({ error: 'Path outside allowed root' })
    return
  }

  try {
    const entries = fs.readdirSync(targetPath, { withFileTypes: true })
    const items = entries
      .filter(e => !e.name.startsWith('.') && e.name !== 'node_modules')
      .map(e => ({
        name: e.name,
        path: path.join(targetPath, e.name),
        type: e.isDirectory() ? 'dir' : 'file',
      }))
      .sort((a, b) => {
        // Dirs before files, then alpha
        if (a.type !== b.type) return a.type === 'dir' ? -1 : 1
        return a.name.localeCompare(b.name)
      })

    res.json({ path: targetPath, items })
  } catch (err) {
    res.status(500).json({ error: String(err) })
  }
})

const PORT = 3001
app.listen(PORT, '127.0.0.1', () => {
  console.log(`IHE file server running at http://127.0.0.1:${PORT}`)
})
