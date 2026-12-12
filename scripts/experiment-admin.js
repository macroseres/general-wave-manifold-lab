// Development-only route for the experiment admin. It exists only under
// `npm run dev` (apply: 'serve'), so the published site has no way to write
// anything: the admin edits src/experiment/curatedExperiments.json on this
// computer, and publishing it is a commit like any other change.
import {readFile, rename, writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {normalizePath} from 'vite'
import {validateExperiment} from '../src/experiment/schema.js'

const ROUTE = '/__admin/curated-experiments'
const FILE = fileURLToPath(new URL('../src/experiment/curatedExperiments.json', import.meta.url))
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

/** Only this app, opened on this computer, may use the route.
 * - The connection must come from this computer: Host and Origin are only
 *   headers, and with `--host` another machine on the network could set them.
 * - Host must name this computer, which blocks DNS rebinding.
 * - A browser always sends Origin on a PUT; it must be this server itself, not
 *   a page served on another local port.
 */
export function localRequest(req) {
  if (!LOOPBACK.has(req.socket?.remoteAddress)) return false
  const host = req.headers.host ?? ''
  if (!LOCAL_HOSTS.has(host.replace(/:\d+$/, ''))) return false
  const origin = req.headers.origin
  if (!origin) return true
  try { return new URL(origin).host === host } catch { return false }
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

/** The file after one change: `experiment` published under `id`, or the entry
 * removed when it is null. Only that entry changes, so a save never undoes an
 * edit made elsewhere (another tab, a git pull) since the admin opened. */
export function applyCuratedChange(current, change) {
  const {id, experiment} = change ?? {}
  if (typeof id !== 'string' || !id.trim()) throw new Error('Experimento sem id')
  if (experiment === undefined) throw new Error('Pedido sem experimento')
  const next = {...current}
  if (experiment === null) delete next[id]
  else next[id] = experiment
  return normalizeCuratedExperiments(next)
}

// One write at a time, and through a temporary file renamed over the original,
// so an interrupted save never leaves half a JSON file that would stop the app.
let writing = Promise.resolve()
function exclusive(task) {
  const run = writing.then(task, task)
  writing = run.catch(() => {})
  return run
}
async function writeAtomically(text) {
  const temporary = `${FILE}.${process.pid}.tmp`
  await writeFile(temporary, text)
  await rename(temporary, FILE)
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
            const change = JSON.parse(await readBody(req))
            const curated = await exclusive(async () => {
              const next = applyCuratedChange(JSON.parse(await readFile(FILE, 'utf8')), change)
              await writeAtomically(JSON.stringify(next, null, 2) + '\n')
              return next
            })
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
