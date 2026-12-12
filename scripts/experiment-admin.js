// Development-only route for the experiment admin. It exists only under
// `npm run dev` (apply: 'serve'), so the published site has no way to write
// anything: the admin edits src/experiment/curatedExperiments.json on this
// computer, and publishing it is a commit like any other change.
import {readFile, writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {normalizePath} from 'vite'
import {validateExperiment} from '../src/experiment/schema.js'

const ROUTE = '/__admin/curated-experiments'
const FILE = fileURLToPath(new URL('../src/experiment/curatedExperiments.json', import.meta.url))
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

const hostOf = value => {
  try { return new URL(value).hostname } catch { return null }
}
// Only a page served from this computer may write: the browser always sends
// Origin on a PUT, and a page from another site cannot fake it.
function localRequest(req) {
  const host = (req.headers.host ?? '').replace(/:\d+$/, '')
  const origin = req.headers.origin
  return LOCAL_HOSTS.has(host) && (!origin || LOCAL_HOSTS.has(hostOf(origin)))
}

function readBody(req, limit = 4_000_000) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', chunk => {
      size += chunk.length
      if (size > limit) { reject(new Error('Arquivo grande demais')); req.destroy(); return }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

/** Every experiment valid and keyed by an id; the form written to the file. */
export function normalizeCuratedExperiments(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Esperado um objeto {id: experimento}')
  return Object.fromEntries(Object.keys(input).sort().map(id => {
    if (!id.trim()) throw new Error('Experimento sem id')
    try { return [id, validateExperiment(input[id])] }
    catch (error) { throw new Error(`${id}: ${error.message}`) }
  }))
}

export default function experimentAdmin() {
  return {
    name: 'experiment-admin',
    apply: 'serve',
    configureServer(server) {
      // The admin updates the running app itself; a reload on every save
      // would close it.
      server.watcher.unwatch(FILE)
      server.middlewares.use(ROUTE, async (req, res) => {
        const send = (status, body) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(body))
        }
        if (!localRequest(req)) return send(403, {error: 'Somente a partir deste computador'})
        try {
          if (req.method === 'GET') return send(200, JSON.parse(await readFile(FILE, 'utf8')))
          if (req.method === 'PUT') {
            if (req.headers['x-experiment-admin'] !== '1') return send(400, {error: 'Pedido inválido'})
            const curated = normalizeCuratedExperiments(JSON.parse(await readBody(req)))
            await writeFile(FILE, JSON.stringify(curated, null, 2) + '\n')
            // The file is not watched, so drop the cached module by hand: a page
            // loaded afterwards gets the new file, and no open page reloads.
            for (const environment of Object.values(server.environments)) {
              const graph = environment.moduleGraph
              for (const module of graph.getModulesByFile(normalizePath(FILE)) ?? []) graph.invalidateModule(module)
            }
            return send(200, curated)
          }
          res.setHeader('Allow', 'GET, PUT')
          return send(405, {error: 'Método não permitido'})
        } catch (error) {
          return send(400, {error: error.message})
        }
      })
    },
  }
}
