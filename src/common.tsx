import { useState } from 'react'
import { ArrowRight, Bookmark, Check, Volume2 } from 'lucide-react'
import type { Mode } from './progress.ts'

export const categories = {
  word: { name: 'Hitta rätt ord', text: 'Gå från tanke till träffsäkra ord och nyanserade uttryck.' },
  scene: {
    name: 'Samtal i praktiken',
    text: 'Svara i verklighetsnära situationer och få konstruktiv respons.',
  },
  voice: { name: 'Röst & tonfall', text: 'Läs högt och få direkt respons på tempo, pauser och tonhöjd.' },
}
export function Art({ mode }: { mode: Mode }) {
  return <span aria-hidden="true" className={'art ' + mode} />
}

export function Save({ saved, onClick }: { saved: boolean; onClick: () => void }) {
  const label = saved ? 'Ta bort från sparade ord' : 'Spara ord'
  return (
    <button
      className={'round save' + (saved ? ' chosen' : '')}
      onClick={onClick}
      aria-pressed={saved}
      title={label}
      aria-label={label}
    >
      <Bookmark size={20} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}

export function Listen({ text }: { text: string }) {
  const [unavailable, set] = useState(false)
  const speak = () => {
    const api = window.speechSynthesis
    const voice = api?.getVoices().find((v) => v.localService && /^sv/i.test(v.lang))
    if (!voice) {
      set(true)
      return
    }
    const u = new SpeechSynthesisUtterance(text)
    u.voice = voice
    u.lang = 'sv-SE'
    u.rate = 0.94
    u.onerror = () => set(true)
    api.cancel()
    api.speak(u)
    set(false)
  }
  return (
    <span className="listen">
      <button onClick={speak} title="Lyssna med svensk röst" className="icon" aria-label="Lyssna">
        <Volume2 size={20} />
      </button>
      {unavailable && (
        <button className="notice" role="status" onClick={() => set(false)}>
          Ingen lokal svensk röst hittades. Lägg till en i enhetens talinställningar. ×
        </button>
      )}
    </span>
  )
}

export function Continue({ last, go }: { last: boolean; go: () => void }) {
  return (
    <button className="primary" onClick={go}>
      {last ? 'Slutför' : 'Nästa övning'}
      {last ? <Check /> : <ArrowRight />}
    </button>
  )
}
