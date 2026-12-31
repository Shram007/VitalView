// Serves the built page the way GitHub Pages does: as plain files, in a folder named after the repository.
// The build that talks to the backend is beside it, at /with-backend/.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const FOLDERS = {
  '/VitalView/': fileURLToPath(new URL('../dist', import.meta.url)),
  '/with-backend/': fileURLToPath(new URL('../dist-backend', import.meta.url)),
}
const PORT = 4173
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }

createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
  const folder = Object.keys(FOLDERS).find((each) => path.startsWith(each))
  const file = folder && join(FOLDERS[folder], normalize('/' + path.slice(folder.length)))
  const target = file && existsSync(file) && statSync(file).isDirectory() ? join(file, 'index.html') : file
  if (!target || !existsSync(target)) return response.writeHead(404).end('Not found')
  response.writeHead(200, { 'Content-Type': TYPES[extname(target)] ?? 'application/octet-stream' })
  createReadStream(target).pipe(response)
}).listen(PORT, () => console.log(`http://localhost:${PORT}/VitalView/`))
