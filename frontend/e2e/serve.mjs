// Serves the built page the way GitHub Pages does: as plain files, in a folder named after the repository.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../dist', import.meta.url))
const FOLDER = '/VitalView/'
const PORT = 4173
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }

createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
  const file = path.startsWith(FOLDER) ? join(ROOT, normalize('/' + path.slice(FOLDER.length)) || '') : null
  const target = file && existsSync(file) && statSync(file).isDirectory() ? join(file, 'index.html') : file
  if (!target || !existsSync(target)) return response.writeHead(404).end('Not found')
  response.writeHead(200, { 'Content-Type': TYPES[extname(target)] ?? 'application/octet-stream' })
  createReadStream(target).pipe(response)
}).listen(PORT, () => console.log(`http://localhost:${PORT}${FOLDER}`))
