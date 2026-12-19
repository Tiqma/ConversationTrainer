import { useEffect, useRef, useState } from 'react'
import { LockKeyhole, Mic, RotateCcw, Square, Timer } from 'lucide-react'
import { estimate, microphone, paceTip, pitchTip, type Reading, type Result } from './audio.ts'
import { tokens } from './coach.ts'
import { Continue, Listen } from './common.tsx'
import type { Scene } from './scenes.ts'

type Session = { stop: () => void; start: number; frames: Reading[] | null }
export default function Voice({ scene, done, last }: { scene: Scene; done: () => void; last: boolean }) {
  const [phase, setPhase] = useState<'ready' | 'waiting' | 'mic' | 'manual' | 'result'>('ready')
  const [error, setError] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const [levels, setLevels] = useState<number[]>([])
  const live = useRef<Session | null>(null)
  const count = tokens(scene.voice).length
  const stop = () => {
    live.current?.stop()
    live.current = null
  }

  useEffect(() => {
    const leave = () => {
      if (live.current) {
        stop()
        setPhase('ready')
        setError('Övningen pausades när du lämnade sidan. Börja om när du är redo.')
      }
    }
    const hide = () => {
      if (document.hidden) leave()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', leave)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', leave)
    }
  }, [])
  function finish() {
    const run = live.current
    if (!run) return
    stop()
    const metrics = estimate(count, (performance.now() - run.start) / 1000, run.frames)
    if (!metrics) {
      setPhase('ready')
      setError(
        run.frames
          ? 'Jag fick för lite tydligt röstljud. Gå närmare mikrofonen eller prova med tidtagning.'
          : 'Läs hela stycket innan du stoppar tidtagningen.',
      )
      return
    }
    setResult(metrics)
    setPhase('result')
  }
  function begin(useMic: boolean) {
    window.speechSynthesis?.cancel()
    stop()
    setError('')
    setElapsed(0)
    setLevels([])
    let interval: number | undefined,
      close = () => {}
    const session: Session = {
      stop: () => {
        close()
        clearInterval(interval)
      },
      start: 0,
      frames: useMic ? [] : null,
    }
    live.current = session
    function ready() {
      session.start = performance.now()
      setPhase(useMic ? 'mic' : 'manual')
      interval = window.setInterval(() => {
        const n = (performance.now() - session.start) / 1000
        setElapsed(n)
        if (n >= 45) finish()
      }, 100)
    }
    if (!useMic) {
      ready()
      return
    }
    setPhase('waiting')
    close = microphone(
      ready,
      (level, pitch) => {
        const time = (performance.now() - session.start) / 1000
        session.frames?.push({ time, pitch, level })
        setLevels((l) => [...l.slice(-47), Math.min(1, level * 10)])
      },
      () => {
        stop()
        setPhase('ready')
        setError(
          'Mikrofonen är inte tillgänglig. Kontrollera behörigheten eller välj tidtagning utan mikrofon.',
        )
      },
    )
  }
  const [before, after] = scene.voice.split(scene.stress)
  const running = phase === 'mic' || phase === 'manual'
  return (
    <>
      <h1>Läs med inlevelse</h1>
      <p>Läs hela stycket en gång. Betona det markerade ordet och låt det höras var tanken vänder.</p>
      <div className="quote voice">
        <blockquote>
          {before}
          <mark>{scene.stress}</mark>
          {after}
        </blockquote>
        {!running && phase !== 'waiting' && <Listen text={scene.voice} />}
      </div>
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
      {phase === 'ready' && (
        <>
          <div className="actions">
            <button className="primary" onClick={() => begin(true)}>
              <Mic />
              Starta mikrofonen
            </button>
            <button className="secondary" onClick={() => begin(false)}>
              <Timer />
              Ta tid utan mikrofon
            </button>
          </div>
          <p className="muted privacy">
            <LockKeyhole />
            Ljud analyseras direkt på enheten. Inget spelas in eller skickas vidare. Utan mikrofon mäts bara
            tiden.
          </p>
        </>
      )}
      {phase === 'waiting' && (
        <div className="actions">
          <p role="status">Väntar på mikrofonåtkomst …</p>
          <button
            className="secondary"
            onClick={() => {
              stop()
              setPhase('ready')
            }}
          >
            Avbryt
          </button>
        </div>
      )}
      {running && (
        <div className="live">
          <div className="line">
            <strong>{phase === 'mic' ? 'Mikrofonen är på' : 'Tidtagning pågår'}</strong>
            <span>{elapsed.toFixed(1).replace('.', ',')} s</span>
          </div>
          {phase === 'mic' && (
            <div className="wave" aria-hidden>
              {Array.from({ length: 48 }, (_, i) => (
                <i key={i} style={{ height: 4 + 42 * (levels[levels.length - 48 + i] ?? 0) + 'px' }} />
              ))}
            </div>
          )}
          <p>Läs nu och stoppa efter sista ordet. Avslutas automatiskt efter 45 sekunder.</p>
          <button className="primary" onClick={finish}>
            <Square fill="currentColor" />
            Klar med läsningen
          </button>
        </div>
      )}
      {phase === 'result' && result && (
        <>
          <div className="metrics" role="status">
            <div>
              <b>{result.rate}</b>ord/min, cirka
            </div>
            <div>
              <b>{result.seconds.toFixed(1).replace('.', ',')} s</b>lästid
            </div>
            {!result.manual && (
              <div>
                <b>{result.pauses}</b>möjliga pauser
              </div>
            )}
          </div>
          <p>
            <strong>Tempo. </strong>
            {paceTip(result.rate)}
          </p>
          {!result.manual && (
            <>
              <p>
                <strong>Tonhöjd. </strong>
                {pitchTip(result.pitchRange, scene.stress)}
              </p>
              <p>
                <strong>Pauser. </strong>
                {result.pauses === 0
                  ? 'Ingen tydlig paus över en halv sekund. Prova att låta nästa tanke vänta ett slag.'
                  : result.pauses > 3
                    ? 'Försök att hålla ihop orden inom varje fras. Spara de längre pauserna till meningssluten.'
                    : 'Prova att flytta en paus till precis före ”' +
                      scene.stress +
                      '”. Hur förändras betydelsen?'}
              </p>
            </>
          )}
          <details>
            <summary>Hur räknas resultatet ut?</summary>
            <p>
              Tempo bygger på textens {count} ord delat med lästiden. Riktmärket 105–165 ord/min är ett
              övningsval. Inga ord känns igen.{' '}
              {result.manual
                ? 'Du tog tiden manuellt. Tonhöjd och pauser kräver mikrofon.'
                : 'Tiden räknas från första till sista upptäckta röstljud. En lucka längre än 0,55 s tolkas som en möjlig paus. Tonhöjden jämförs inom din egen läsning. Brus och röstläge kan påverka resultatet. Analysen avgör varken känsla eller om du betonade rätt ord.'}
            </p>
          </details>
          <div className="actions">
            <button className="secondary" onClick={() => setPhase('ready')}>
              <RotateCcw />
              Läs igen
            </button>
            <Continue go={done} last={last} />
          </div>
        </>
      )}
    </>
  )
}
