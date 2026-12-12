// Development-only route for the experiment admin. It exists only under
// `npm run dev` (apply: 'serve'), so the published site has no way to write
// anything: the admin edits src/experiment/curatedExperiments.json on this
// computer, and publishing it is a commit like any other change.
import {readFile, rename, unlink, writeFile} from 'node:fs/promises'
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

/** An error with the HTTP status it is answered with. */
class RequestError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

// The body is read to its end even when too large, so the client gets the
// 413 answer instead of a dropped connection.
function readBody(req, limit = 4_000_000) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', chunk => {
      size += chunk.length
      if (size <= limit) chunks.push(chunk)
    })
    req.on('end', () => size > limit
      ? reject(new RequestError(413, 'Arquivo grande demais'))
      : resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

// Names that an object literal treats as its prototype, not as an entry.
const RESERVED_IDS = new Set(['__proto__', 'constructor', 'prototype'])
function checkId(id) {
  if (typeof id !== 'string' || !id.trim()) throw new Error('Experimento sem id')
  if (id !== id.trim()) throw new Error('Id com espaços nas pontas: ' + JSON.stringify(id))
  if (RESERVED_IDS.has(id)) throw new Error('Id reservado: ' + id)
}

/** The file after one change: `experiment` published under `id`, or the entry
 * removed when it is null. Only that entry changes, so a save never undoes an
 * edit made elsewhere (another tab, a git pull) since the admin opened. */
export function applyCuratedChange(current, change) {
  const {id, experiment} = change ?? {}
  checkId(id)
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
  // On Windows the rename fails while an editor or antivirus holds the file:
  // try again briefly, and remove the temporary file if it still fails.
  for (let attempt = 0; ; attempt++) {
    try { await rename(temporary, FILE); return }
    catch (error) {
      if (attempt < 5 && ['EPERM', 'EBUSY', 'EACCES'].includes(error.code)) {
        await new Promise(resolve => setTimeout(resolve, 50 * (attempt + 1)))
        continue
      }
      await unlink(temporary).catch(() => {})
      throw new RequestError(500, 'Não foi possível gravar curatedExperiments.json (' + (error.code ?? 'erro') + ')')
    }
  }
}

// The stored file: a failure is the server's (500), and the message names
// the file without the absolute path of this computer.
async function readCurated() {
  let text
  try { text = await readFile(FILE, 'utf8') }
  catch (error) { throw new RequestError(500, 'curatedExperiments.json não pôde ser lido (' + (error.code ?? 'erro') + ')') }
  try { return JSON.parse(text) }
  catch { throw new RequestError(500, 'curatedExperiments.json não é JSON válido') }
}

/** Every experiment valid and keyed by an id; the form written to the file. */
export function normalizeCuratedExperiments(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Esperado um objeto {id: experimento}')
  return Object.fromEntries(Object.keys(input).sort().map(id => {
    checkId(id)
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
          if (req.method === 'GET') return send(200, await readCurated())
          if (req.method === 'PUT') {
            if (req.headers['x-experiment-admin'] !== '1') return send(400, {error: 'Pedido inválido'})
            let change
            try { change = JSON.parse(await readBody(req)) }
            catch (error) { throw error instanceof RequestError ? error : new RequestError(400, 'Pedido não é JSON válido') }
            const curated = await exclusive(async () => {
              const next = applyCuratedChange(await readCurated(), change)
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
          // Unclassified errors come from the request (an invalid experiment).
          return send(error instanceof RequestError ? error.status : 400, {error: error.message})
        }
      })
    },
  }
}
