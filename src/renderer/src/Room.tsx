import { useEffect, useRef, useState } from 'react'
import type { Message } from './types'

type Props = {
  messages: Message[]
  lens: string | null
  speak?: (text: string) => void
  onReset: () => void
  hasBranch: boolean
  onAsk?: (question: string) => void
  busy: boolean
  inputNote: string | null
  sceneId: string
  characterName: string
  characters: { id: string; name: string }[]
  characterId: string
  onCharacter: (id: string) => void
}

export default function Room(p: Props) {
  const end = useRef<HTMLDivElement>(null)
  const [question, setQuestion] = useState('')
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [p.messages, p.lens])
  const lastCharacter = [...p.messages].reverse().find((m) => m.kind === 'character' && !m.streaming)

  const send = () => {
    const q = question.trim()
    if (!q || !p.onAsk || p.busy) return
    p.onAsk(q)
    setQuestion('')
  }

  return (
    <section className="card room-card">
      <div className="card-top">
        <p className="who-line">
          ROOM ·{' '}
          <select value={p.characterId} onChange={(e) => p.onCharacter(e.target.value)} aria-label="Character">
            {p.characters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          , scene {p.sceneId}
        </p>
        {p.hasBranch && (
          <button className="secondary small" onClick={p.onReset}>
            close branch
          </button>
        )}
      </div>
      <div className="messages">
        {p.messages.map((m, i) =>
          m.kind === 'stimulus' ? (
            <div key={i} className={`stimulus${m.error ? ' error' : ''}`}>
              <span className="stimulus-label">{m.who}</span>
              {m.text}
            </div>
          ) : (
            <div key={i} className={`msg ${m.kind === 'you' ? 'me' : 'ch'}${m.shock ? ' shock' : ''}${m.streaming ? ' streaming' : ''}`}>
              {m.kind === 'character' && <div className="who">{m.who}</div>}
              <span>{m.text || (m.streaming ? '…' : '')}</span>
              {m.note && <div className="small-note">{m.note}</div>}
              {p.speak && m === lastCharacter && (
                <button className="speaker" onClick={() => p.speak?.(m.text)}>
                  speak
                </button>
              )}
            </div>
          )
        )}
        {p.lens && (
          <div className="lens">
            <b>Character editor (sample note):</b> {p.lens}
          </div>
        )}
        <div ref={end} />
      </div>
      <div className="ask-row">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') send()
          }}
          placeholder={p.inputNote ?? `Say something to ${p.characterName}`}
          disabled={!p.onAsk || p.busy}
          aria-label={`Say something to ${p.characterName}`}
        />
        <button onClick={send} disabled={!p.onAsk || p.busy || !question.trim()}>
          {p.busy ? '…' : 'say'}
        </button>
      </div>
    </section>
  )
}
