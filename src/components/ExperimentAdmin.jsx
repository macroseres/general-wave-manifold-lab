import {useEffect, useMemo, useRef, useState} from 'react'
import {catalogEntries} from '../experiment/catalog.js'
import {LAYER_IDS} from '../experiment/layers.js'
import {COEFFICIENT_KEYS, validateExperiment} from '../experiment/schema.js'
import {replaceCuratedExperiments, storedExperimentKey} from '../experiment/storedExperiments.js'
import {DEFAULT_STATE_WINDOW} from '../geometry/state/stateSpaceView.js'
import {schaefferShearerExamples, symmetricSchaefferShearerExamples} from '../experiment/schaefferShearerExamples.js'

// Development-only admin: edits the default of every menu experiment and
// writes them to src/experiment/curatedExperiments.json through the dev
// server (scripts/experiment-admin.js). The published site never loads it.
const ROUTE = '/__admin/curated-experiments'

const LAYER_LABELS = {
  E: 'ℰ', J: '𝒥', 'B-': 'B⁻', 'B+': 'B⁺', 'BT-': 'BT⁻', 'BT+': 'BT⁺', 'Hys-': 'Hys⁻', 'Hys+': 'Hys⁺', DS: 'DS',
  'C-slow': '𝒞 lenta', 'C-fast': '𝒞 rápida', 'S-': 'S⁻', 'S+': 'S⁺', 'K-': 'K⁻', 'K+': 'K⁺',
  'H-left': 'H(U_L)', 'H-right': 'H(U_R)',
}
const DEFAULT_VIEW3D = {axisScale: {tau: 1.75, Y: .25, zc: 2.55}, samplingWindow: {tauMin: -1, tauMax: 1, YMin: -6, YMax: 6}}

const clone = value => JSON.parse(JSON.stringify(value))
// The 3D view an experiment opens with when it keeps none: its study's, if
// the study sets one (Schaeffer–Shearer), else the app's default.
function studyView3d(study) {
  const example = [...schaefferShearerExamples, ...symmetricSchaefferShearerExamples]
    .find(item => study === `schaeffer-shearer-${item.id}`)
  return example ? {axisScale: {...example.axisScale}, samplingWindow: {...example.domain}} : clone(DEFAULT_VIEW3D)
}

async function request(method, body) {
  const response = await fetch(ROUTE, {
    method,
    headers: method === 'PUT' ? {'Content-Type': 'application/json', 'X-Experiment-Admin': '1'} : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error ?? `Erro ${response.status}`)
  return data
}

function NumberField({label, value, onChange}) {
  const [text, setText] = useState(String(value ?? ''))
  useEffect(() => setText(String(value ?? '')), [value])
  return <label className="experimentAdminNumber"><span>{label}</span>
    <input type="number" step="any" value={text} onChange={event => {
      setText(event.target.value)
      const number = Number(event.target.value)
      if (event.target.value.trim() !== '' && Number.isFinite(number)) onChange(number)
    }}/>
  </label>
}

function Group({title, children, optional, enabled, onToggle}) {
  return <fieldset className="experimentAdminGroup">
    <legend>{optional ? <label><input type="checkbox" checked={enabled} onChange={event => onToggle(event.target.checked)}/> {title}</label> : title}</legend>
    {(!optional || enabled) && children}
  </fieldset>
}

export default function ExperimentAdmin({captureCurrent, onOpenEntry, onClose}) {
  const entries = useMemo(() => catalogEntries(), [])
  const [curated, setCurated] = useState(null)
  const [selectedId, setSelectedId] = useState(entries[0]?.id ?? null)
  const [draft, setDraft] = useState(null)
  const [filter, setFilter] = useState('')
  const [status, setStatus] = useState('Carregando…')
  const [busy, setBusy] = useState(false)
  const closeRef = useRef(null)

  useEffect(() => {
    request('GET').then(data => { setCurated(data); setStatus('') })
      .catch(error => setStatus('Não foi possível ler o arquivo: ' + error.message))
  }, [])
  useEffect(() => {
    closeRef.current?.focus()
    const onKey = event => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const entry = entries.find(item => item.id === selectedId) ?? null
  const isCurated = Boolean(entry && curated?.[entry.id])
  const savedHere = Boolean(entry && globalThis.localStorage?.getItem(storedExperimentKey(entry)))
  useEffect(() => {
    if (!entry || !curated) return
    setDraft(clone(curated[entry.id] ?? entry.experiment))
  }, [entry, curated])

  const visible = entries.filter(item => {
    const query = filter.trim().toLowerCase()
    return !query || item.title.toLowerCase().includes(query) || item.id.toLowerCase().includes(query)
  })
  const update = change => setDraft(previous => ({...previous, ...change(previous)}))
  const setState = (side, index, value) => update(previous => {
    const state = [...(previous.states[side] ?? [0, 0])]
    state[index] = value
    return {states: {...previous.states, [side]: state}}
  })

  // Only the changed entry is sent; the server merges it into the current file.
  const write = async (id, experiment) => {
    setBusy(true)
    try {
      const written = await request('PUT', {id, experiment})
      setCurated(written)
      replaceCuratedExperiments(written)
      return written
    } finally { setBusy(false) }
  }
  const publish = async () => {
    try {
      const experiment = validateExperiment({...draft, title: entry.title})
      await write(entry.id, experiment)
      // The copy saved in this browser would hide the published one.
      globalThis.localStorage?.removeItem(storedExperimentKey(entry))
      setStatus('Gravado em curatedExperiments.json · ' + entry.title)
    } catch (error) { setStatus('Não gravado: ' + error.message) }
  }
  const revert = async () => {
    try {
      await write(entry.id, null)
      setStatus('Voltou ao padrão do código · ' + entry.title)
    } catch (error) { setStatus('Não gravado: ' + error.message) }
  }
  const useCurrent = () => {
    const current = captureCurrent()
    // The study belongs to the entry, not to what happens to be open.
    setDraft({...current, title: entry.title, ...(entry.experiment.study ? {study: entry.experiment.study} : {})})
    setStatus('Rascunho com o estado atual do app; grave para publicar.')
  }
  const useSaved = () => {
    try {
      setDraft(JSON.parse(globalThis.localStorage.getItem(storedExperimentKey(entry))))
      setStatus('Rascunho com a cópia salva neste navegador; grave para publicar.')
    } catch (error) { setStatus('Cópia salva ilegível: ' + error.message) }
  }

  let problem = null
  if (draft) {
    try { validateExperiment({...draft, title: entry?.title}) } catch (error) { problem = error.message }
  }

  return <div className="helpBackdrop" onMouseDown={onClose}>
    <section className="helpDialog experimentAdminDialog" role="dialog" aria-modal="true" aria-labelledby="experiment-admin-title"
      onMouseDown={event => event.stopPropagation()}>
      <header className="helpHeader"><div>
        <h2 id="experiment-admin-title">Admin dos experimentos</h2>
        <p>Só em <code>npm run dev</code>. Grava o padrão de cada experimento em <code>src/experiment/curatedExperiments.json</code>; para publicar, faça commit e push.</p>
      </div><button ref={closeRef} type="button" onClick={onClose}>Fechar</button></header>
      <div className="experimentAdminBody">
        <nav className="experimentAdminList" aria-label="Experimentos do menu">
          <input type="search" placeholder="Filtrar" aria-label="Filtrar experimentos" value={filter} onChange={event => setFilter(event.target.value)}/>
          <ul>{visible.map(item => <li key={item.id}>
            <button type="button" aria-current={item.id === selectedId} onClick={() => setSelectedId(item.id)}>
              {item.title}{curated?.[item.id] && <span className="experimentAdminBadge" title="Personalizado no arquivo">●</span>}
            </button>
          </li>)}</ul>
        </nav>
        <div className="experimentAdminEditor">
          {!entry || !draft ? <p>{status || 'Selecione um experimento.'}</p> : <>
            <h3>{entry.title}</h3>
            <p className="experimentAdminMeta"><code>{entry.id}</code> · {isCurated ? 'personalizado no arquivo' : 'padrão do código'}
              {savedHere && ' · há uma cópia salva neste navegador'}{draft.study && <> · estudo <code>{draft.study}</code></>}</p>
            <div className="experimentLoadActions">
              <button type="button" onClick={() => onOpenEntry(entry)}>Abrir no app</button>
              <button type="button" onClick={useCurrent}>Usar o estado atual do app</button>
              {savedHere && <button type="button" onClick={useSaved}>Usar a cópia salva neste navegador</button>}
            </div>

            <Group title="Camadas ligadas ao abrir" optional enabled={Array.isArray(draft.layers)}
              onToggle={on => update(() => ({layers: on ? [] : undefined}))}>
              <div className="experimentAdminLayers">{LAYER_IDS.map(id => <label key={id}>
                <input type="checkbox" checked={draft.layers?.includes(id) ?? false} onChange={event => update(previous => ({
                  layers: LAYER_IDS.filter(layer => layer === id ? event.target.checked : previous.layers?.includes(layer)),
                }))}/> {LAYER_LABELS[id] ?? id}
              </label>)}</div>
            </Group>

            <Group title="Estados de Riemann">
              {['left', 'right'].map(side => <div key={side} className="experimentAdminRow">
                <label><input type="checkbox" checked={Boolean(draft.states[side])} onChange={event => update(previous => ({
                  states: {...previous.states, [side]: event.target.checked ? [0, 0] : null},
                  ...(!event.target.checked ? {construction: undefined} : {}),
                }))}/> {side === 'left' ? 'U_L' : 'U_R'}</label>
                {draft.states[side] && <>
                  <NumberField label="u" value={draft.states[side][0]} onChange={value => setState(side, 0, value)}/>
                  <NumberField label="v" value={draft.states[side][1]} onChange={value => setState(side, 1, value)}/>
                </>}
              </div>)}
            </Group>

            <Group title="Cadeia a construir" optional enabled={Boolean(draft.construction)}
              onToggle={on => update(() => ({construction: on ? {pattern: null} : undefined}))}>
              <label className="experimentAdminNumber"><span>Padrão</span>
                <input type="text" value={draft.construction?.pattern ?? ''} placeholder="automático"
                  onChange={event => update(() => ({construction: {pattern: event.target.value.trim() || null}}))}/></label>
            </Group>

            <Group title="Vista 3D" optional enabled={Boolean(draft.view3d)}
              onToggle={on => update(previous => ({view3d: on ? studyView3d(previous.study) : undefined}))}>
              <div className="experimentAdminRow"><span>Escala visual</span>
                {['tau', 'Y', 'zc'].map(key => <NumberField key={key} label={key === 'tau' ? 'τ' : key === 'zc' ? 'z_c' : 'Y'}
                  value={draft.view3d?.axisScale?.[key]} onChange={value => update(previous => ({
                    view3d: {...previous.view3d, axisScale: {...(previous.view3d.axisScale ?? DEFAULT_VIEW3D.axisScale), [key]: value}},
                  }))}/>)}
              </div>
              <div className="experimentAdminRow"><span>Janela de amostragem</span>
                {['tauMin', 'tauMax', 'YMin', 'YMax'].map(key => <NumberField key={key} label={key.replace('tau', 'τ ')}
                  value={draft.view3d?.samplingWindow?.[key]} onChange={value => update(previous => ({
                    view3d: {...previous.view3d, samplingWindow: {...(previous.view3d.samplingWindow ?? DEFAULT_VIEW3D.samplingWindow), [key]: value}},
                  }))}/>)}
              </div>
            </Group>

            <Group title="Janela do plano de estados" optional enabled={Boolean(draft.stateWindow)}
              onToggle={on => update(() => ({stateWindow: on ? {...DEFAULT_STATE_WINDOW} : undefined}))}>
              <div className="experimentAdminRow">
                {['uMin', 'uMax', 'vMin', 'vMax'].map(key => <NumberField key={key} label={key} value={draft.stateWindow?.[key]}
                  onChange={value => update(previous => ({stateWindow: {...previous.stateWindow, [key]: value}}))}/>)}
              </div>
            </Group>

            <Group title="Fluxo">
              <div className="experimentAdminFlux">{COEFFICIENT_KEYS.map(key => <NumberField key={key} label={key} value={draft.flux[key]}
                onChange={value => update(previous => ({flux: {...previous.flux, [key]: value}}))}/>)}</div>
            </Group>

            {problem && <p className="experimentAdminProblem" role="alert">{problem}</p>}
            <div className="experimentLoadActions">
              <button type="button" disabled={busy || Boolean(problem)} onClick={publish}>Gravar no arquivo</button>
              {isCurated && <button type="button" disabled={busy} onClick={revert}>Voltar ao padrão do código</button>}
              <button type="button" disabled={busy} onClick={() => setDraft(clone(curated?.[entry.id] ?? entry.experiment))}>Descartar mudanças</button>
            </div>
          </>}
          {status && entry && draft && <p className="experimentAdminStatus" role="status">{status}</p>}
        </div>
      </div>
    </section>
  </div>
}
