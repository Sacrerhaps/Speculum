import { useEffect, useRef, useState } from 'react'
import type { Health } from '../../shared/shell'
import type { InjectionLabel } from '../../shared/story'
import { INJECTION_FRAMES, INJECTION_LABELS } from '../../shared/knowledge'
import { CHARACTERS, OPENERS, PINS, SCENES, WORK_TITLE, getCharacter } from '../../sample'
import Room from './Room'
import Tesseract from './Tesseract'
import Timeline from './Timeline'
import type { Message, Pending, Placed } from './types'
import { toneCut, toneIsOn, toneOff, toneOn } from './tone'

const reaction = '(Something has just reached you. Say what you say, if anything.)'

function openingMessages(characterId: string): Message[] {
  const opener = OPENERS.find((o) => o.characterId === characterId)
  const name = getCharacter(characterId)?.name ?? characterId
  if (!opener) return []
  return [
    { kind: 'you', who: 'you', text: opener.question },
    { kind: 'character', who: name.toUpperCase(), text: opener.reply, note: 'sample reply, written by hand' }
  ]
}

export default function App() {
  const shell = window.speculum
  const [health, setHealth] = useState<Health | null>(null)
  const [characterId, setCharacterId] = useState(CHARACTERS[0].id)
  const [n, setN] = useState(() => OPENERS.find((o) => o.characterId === CHARACTERS[0].id)?.sceneOrder ?? 1)
  const [gaze, setGaze] = useState(0)
  const [placed, setPlaced] = useState<Placed[]>([])
  const [pending, setPending] = useState<Pending | null>(null)
  const [messages, setMessages] = useState<Message[]>(() => openingMessages(CHARACTERS[0].id))
  const [lens, setLens] = useState<string | null>(null)
  const [shake, setShake] = useState(0)
  const [tremble, setTremble] = useState(false)
  const [tone, setTone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [voice, setVoice] = useState(false)
  const [total, setTotal] = useState(0)
  const [keyForm, setKeyForm] = useState(false)
  const [keyText, setKeyText] = useState('')
  const strip = useRef<HTMLDivElement>(null)

  const character = getCharacter(characterId) ?? CHARACTERS[0]
  const pins = PINS.filter((p) => p.characterId === characterId)
  const scene = SCENES[n - 1]

  const refreshHealth = () => shell?.health().then(setHealth).catch(() => setHealth(null))
  useEffect(() => {
    void refreshHealth()
  }, [shell])

  const switchCharacter = (id: string) => {
    setCharacterId(id)
    setN(OPENERS.find((o) => o.characterId === id)?.sceneOrder ?? 1)
    setPlaced([])
    setPending(null)
    setLens(null)
    setMessages(openingMessages(id))
    void shell?.hush()
  }

  const drop = (factId: string, x: number, clientX: number, clientY: number) => {
    const r = strip.current?.getBoundingClientRect()
    setPending({ factId, x, left: r ? clientX - r.left : 0, top: r ? clientY - r.top : 0 })
  }

  const inject = (label: InjectionLabel) => {
    if (!pending) return
    const pin = pins.find((p) => p.factId === pending.factId)
    if (!pin) return
    const next: Placed[] = [...placed, { factId: pin.factId, label, x: pending.x }]
    setPlaced(next)
    setMessages((m) => [...m, { kind: 'stimulus', who: `${pin.name} · ${label}`, text: `${INJECTION_FRAMES[label]} "${pin.stimulus}"` }])
    setPending(null)
    setShake((s) => s + 1)
    setTremble(true)
    setTimeout(() => setTremble(false), 1200)
    toneCut()
    if (shell && health?.keyStored) {
      void ask(reaction, next, true)
    } else {
      setMessages((m) => [
        ...m,
        { kind: 'character', who: `${character.name.toUpperCase()} · scene ${scene.id}`, text: pin.sampleReply, shock: true, note: 'sample reply, written by hand, not model output' }
      ])
      setLens(pin.lens)
      if (voice) void shell?.speak(pin.sampleReply)
    }
  }

  const closeBranch = () => {
    setPlaced([])
    setMessages(openingMessages(characterId))
    setLens(null)
    setPending(null)
    void shell?.hush()
  }

  const toggleTone = async () => {
    if (toneIsOn()) {
      toneOff()
      setTone(false)
    } else {
      await toneOn()
      setTone(true)
    }
  }

  const saveKey = async () => {
    const key = keyText.trim()
    if (!shell || !key) return
    await shell.saveKey(key)
    setKeyText('')
    setKeyForm(false)
    await refreshHealth()
  }

  // A live question: the pack is built in the main process and the reply streams back in chunks.
  const ask = async (question: string, injections: Placed[] = placed, silent = false) => {
    if (!shell || busy) return
    const who = `${character.name.toUpperCase()} · scene ${scene.id}`
    const history = messages.filter((m) => !m.error).map((m) => ({ role: m.kind, text: m.text }))
    setMessages((m) => [...m, ...(silent ? [] : [{ kind: 'you' as const, who: 'you', text: question }]), { kind: 'character', who, text: '', streaming: true }])
    setBusy(true)
    const stop = shell.onChunk((chunk) => {
      setMessages((m) => {
        const last = m[m.length - 1]
        if (!last?.streaming) return m
        return [...m.slice(0, -1), { ...last, text: last.text + chunk }]
      })
    })
    try {
      const r = await shell.ask({
        question,
        characterId,
        time: scene.end,
        scene: scene.id,
        history,
        injections: injections.map((p) => ({ factId: p.factId, label: p.label }))
      })
      setTotal((t) => t + r.cost)
      const note = `${r.model} · ${(r.cost * 100).toFixed(1)}¢ · cache read ${r.cacheRead}`
      setMessages((m) => {
        const last = m[m.length - 1]
        if (!last?.streaming) return m
        const text = r.refusal ? `${last.text} (refused: ${r.refusal})`.trim() : r.text || last.text
        return [...m.slice(0, -1), { ...last, text, streaming: false, note, shock: silent }]
      })
      if (voice && r.text && !r.refusal) void shell.speak(r.text)
    } catch (e) {
      const text = e instanceof Error ? e.message : 'Unknown error.'
      setMessages((m) => [...m.filter((x) => !x.streaming), { kind: 'stimulus', who: 'engine', text, error: true }])
    } finally {
      stop()
      setBusy(false)
    }
  }

  const last = placed[placed.length - 1]
  const lastPin = last ? pins.find((p) => p.factId === last.factId) : undefined
  const branch = lastPin ? { source: lastPin.order, target: n } : null
  const keyStored = Boolean(health?.keyStored)
  const dot = !shell ? 'none' : keyStored ? 'ok' : 'warn'
  const dotInfo = health
    ? `Electron ${health.versions.electron} · Chromium ${health.versions.chrome}${keyStored ? '' : ' · no API key'}`
    : 'browser mode: no shell connected'
  const inputNote = !shell ? 'conversation needs the desktop app' : !keyStored ? 'add an API key first (top right)' : null

  return (
    <div className={`room${tremble ? ' tremble' : ''}`}>
      <header className="top">
        <div>
          <h1>SPECULUM</h1>
          <p>{WORK_TITLE} · sample data · fourth dimension</p>
        </div>
        <div className="top-right">
          {shell && (
            <>
              {total > 0 && <span className="total">{(total * 100).toFixed(1)}¢</span>}
              <button className={`secondary small${voice ? ' on' : ''}`} onClick={() => setVoice((v) => !v)}>
                {voice ? 'voice on' : 'voice off'}
              </button>
              {keyForm ? (
                <span className="key-form">
                  <input
                    type="password"
                    value={keyText}
                    onChange={(e) => setKeyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void saveKey()
                    }}
                    placeholder="API key"
                    aria-label="API key"
                    autoFocus
                  />
                  <button className="small" onClick={() => void saveKey()}>
                    save
                  </button>
                  <button className="secondary small" onClick={() => setKeyForm(false)}>
                    cancel
                  </button>
                </span>
              ) : (
                <button className="secondary small" onClick={() => setKeyForm(true)}>
                  {keyStored ? 'change key' : 'add API key'}
                </button>
              )}
            </>
          )}
          <span className={`shell-dot ${dot}`} title={dotInfo} />
        </div>
      </header>

      <section className="strip" ref={strip}>
        <p className="small-title">
          timeline · {character.name}'s horizon · end of scene {scene.id}
          {placed.length ? ' · branch open' : ''}
        </p>
        <Timeline n={n} setN={setN} pins={pins} placed={placed} pending={pending} characterName={character.name} onDrop={drop} />
        <p className="hint">
          {placed.length ? `${character.name} now lives with this fact.` : `Take a dark pin and pull it to the left of ${character.name}'s moment: the god's hand.`}
        </p>
        {pending && (
          <div className="picker" style={{ left: pending.left, top: pending.top }}>
            <p>How does this reach {character.name}?</p>
            {INJECTION_LABELS.map((label) => (
              <button key={label} onClick={() => inject(label)}>
                {label}
              </button>
            ))}
            <button className="secondary" onClick={() => setPending(null)}>
              cancel
            </button>
          </div>
        )}
      </section>

      <div className="body">
        <div className="dimension">
          <Tesseract gaze={gaze} n={n} branch={branch} shake={shake} />
          <div className="gaze">
            <span>reading order</span>
            <input type="range" min={0} max={100} step={1} value={Math.round(gaze * 100)} onChange={(e) => setGaze(+e.target.value / 100)} aria-label="Gaze" />
            <span>story time</span>
            <button className={`secondary small${tone ? ' on' : ''}`} onClick={toggleTone}>
              {tone ? 'room tone on' : 'room tone'}
            </button>
          </div>
          <p className="caption">
            {SCENES.length} scenes inside the tesseract · x = reading order, w = story time · bright dot = what {character.name} knows
          </p>
        </div>
        <aside className="side">
          <Room
            messages={messages}
            lens={lens}
            speak={shell ? (t) => void shell.speak(t) : undefined}
            onReset={closeBranch}
            hasBranch={placed.length > 0}
            onAsk={shell && keyStored ? (q) => void ask(q) : undefined}
            busy={busy}
            inputNote={inputNote}
            sceneId={scene.id}
            characterName={character.name}
            characters={CHARACTERS.map((c) => ({ id: c.id, name: c.name }))}
            characterId={characterId}
            onCharacter={switchCharacter}
          />
        </aside>
      </div>
    </div>
  )
}
