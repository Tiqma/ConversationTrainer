import { useEffect, useRef, useState } from 'react'
import { LockKeyhole, Mic, RotateCcw, Square, Timer } from 'lucide-react'
import {
  speechClock,
  silenceLimit,
  estimate,
  microphone,
  paceTip,
  pitchTip,
  type Reading,
  type Result,
} from './audio.ts'
import { Continue, Listen } from './common.tsx'

type Session = { stop: () => void; start: number; frames: Reading[] | null }
type VoiceProps = { voice: string; stress?: string; done: () => void; last?: boolean }
export default function Voice({ voice, stress, done, last = false }: VoiceProps) {
  const personal = !stress
  const words = Array.from(voice.matchAll(/[\p{L}\p{M}]+/gu))
  const [emphasis, setEmphasis] = useState(() =>
    stress
      ? words.findIndex((w) => w[0] === stress)
      : words.reduce((best, w, i) => (w[0].length > words[best][0].length ? i : best), 0),
  )
  const chosen = words[emphasis]
  const focus = chosen[0]
  const [phase, setPhase] = useState<'ready' | 'waiting' | 'mic' | 'manual' | 'result'>('ready')
  const [error, setError] = useState('')
  const [automatic, setAutomatic] = useState(true)
  const [idle, setIdle] = useState(0)
  const [reason, setReason] = useState('')
  const [previous, setPrevious] = useState<Result | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const [levels, setLevels] = useState<number[]>([])
  const live = useRef<Session | null>(null)
  const passage = useRef<HTMLDivElement>(null)
  const summary = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    // Starting the microphone can shrink the page below a long response.
    if (phase === 'mic' || phase === 'manual') passage.current?.scrollIntoView({ block: 'start' })
    if (phase === 'result') summary.current?.scrollIntoView({ block: 'start' })
  }, [phase])
  const count = words.length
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
  function finish(cause: string) {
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
    setReason(cause)
    setPrevious(result)
    setResult(metrics)
    setPhase('result')
  }
  function begin(useMic: boolean) {
    window.speechSynthesis?.cancel()
    stop()
    setError('')
    setElapsed(0)
    setIdle(0)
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
        if (n >= 45) return finish('Tidsgränsen på 45 sekunder nåddes.')
        if (!session.frames) {
          setElapsed(n)
          return
        }
        const clock = speechClock(session.frames, n)
        setElapsed(clock.seconds)
        setIdle(clock.silence)
        if (automatic && clock.finished)
          finish('Läsningen avslutades automatiskt efter 2,5 sekunders tystnad.')
        else if (n >= 12 && !clock.seconds) {
          stop()
          setPhase('ready')
          setError('Ingen röst hördes på 12 sekunder. Mikrofonen är av. Starta igen när du är redo.')
        }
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
  const before = voice.slice(0, chosen.index)
  const after = voice.slice(chosen.index + focus.length)
  const running = phase === 'mic' || phase === 'manual'
  return (
    <>
      <h1>{personal ? 'Säg din replik högt' : 'Läs med inlevelse'}</h1>
      <p>
        {personal
          ? 'Tänk dig att personen står framför dig. Välj vilket ord du vill betona och säg hela repliken.'
          : result && phase === 'ready'
            ? 'Prova att flytta betoningen. Hur ändras det lyssnaren uppfattar?'
            : 'Läs hela stycket en gång. Betona det markerade ordet och låt det höras var tanken vänder.'}
      </p>
      <div ref={passage} className="quote voice">
        <blockquote>
          {before}
          <mark>{focus}</mark>
          {after}
        </blockquote>
        {!running && phase !== 'waiting' && <Listen text={voice} />}
      </div>
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
      {phase === 'ready' && (
        <>
          {(personal || result) && (
            <label className="stress">
              Betona
              <select value={emphasis} onChange={(e) => setEmphasis(Number(e.target.value))}>
                {words.map(([word], i) => (
                  <option value={i} key={i}>
                    {i + 1}. {word}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="timing">
            <label>
              <input type="checkbox" checked={automatic} onChange={(e) => setAutomatic(e.target.checked)} />{' '}
              Automatiskt stopp efter 2,5 sekunders tystnad
            </label>
            <p>
              Med mikrofon räknas tiden från första till sista röstljudet.{' '}
              {automatic
                ? 'Du kan även stoppa själv.'
                : 'Tryck på stopp när du är klar. Du kan ta längre tankepauser.'}{' '}
              Max 45 sekunder.
            </p>
            <p>Utan mikrofon tar du tiden själv från start till stopp.</p>
          </div>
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
      {personal && phase === 'ready' && (
        <button className="textbtn" onClick={done}>
          Tillbaka till repliken
        </button>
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
            <strong role="status">
              {phase === 'manual'
                ? 'Tidtagning pågår'
                : !elapsed
                  ? 'Mikrofonen är på · börja prata'
                  : idle < 0.55
                    ? 'Din röst hörs'
                    : automatic
                      ? 'Paus · fortsätt prata eller vänta'
                      : 'Paus · fortsätt eller stoppa'}
            </strong>
            <span>{elapsed.toFixed(1).replace('.', ',')} s</span>
          </div>
          {phase === 'mic' && (
            <div className="wave" aria-hidden>
              {Array.from({ length: 48 }, (_, i) => (
                <i key={i} style={{ height: 4 + 42 * (levels[levels.length - 48 + i] ?? 0) + 'px' }} />
              ))}
            </div>
          )}
          <p>
            {phase === 'manual'
              ? 'Stoppa tiden när du läst sista ordet.'
              : !elapsed
                ? 'Klockan startar när din röst hörs. Utan tal stängs mikrofonen efter 12 s.'
                : automatic && idle >= 0.55
                  ? 'Om du fortsätter räknas pausen in. Avslutas om ' +
                    Math.max(0, silenceLimit - idle)
                      .toFixed(1)
                      .replace('.', ',') +
                    ' s vid fortsatt tystnad.'
                  : automatic
                    ? 'Tiden stannar vid sista röstljudet. Automatiskt stopp efter 2,5 s tystnad.'
                    : 'Tryck på stopp när du är klar. Tystnad efter sista ordet räknas bort.'}{' '}
            Max 45 s.
          </p>
          <button className="primary" onClick={() => finish('Du stoppade tidtagningen.')}>
            <Square fill="currentColor" />
            Stoppa och visa resultat
          </button>
        </div>
      )}
      {phase === 'result' && result && (
        <>
          <p ref={summary} role="status" className="hint">
            {reason}{' '}
            {result.manual
              ? 'Tiden räknas från startknappen tills klockan stoppas.'
              : 'Mikrofonen är av. Tystnad före och efter talet är borträknad.'}
          </p>
          <div className="metrics">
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
            {previous && previous.manual === result.manual && (
              <span className="compare">
                Förra försöket tog {previous.seconds.toFixed(1).replace('.', ',')} s, cirka {previous.rate}{' '}
                ord/min. Kändes betoningen tydligare den här gången?
              </span>
            )}
            <strong>Tempo. </strong>
            {paceTip(result.rate)}
            {count < 10 && ' Repliken är kort. En liten paus påverkar därför tempot mycket.'}
          </p>
          {!result.manual && (
            <>
              <p>
                <strong>Tonhöjd. </strong>
                {pitchTip(result.pitchRange, focus)}
              </p>
              <p>
                <strong>Pauser. </strong>
                {result.pauses === 0
                  ? 'Ingen tydlig paus över en halv sekund. Prova att låta nästa tanke vänta ett slag.'
                  : result.pauses > 3
                    ? 'Försök att hålla ihop orden inom varje fras. Spara de längre pauserna till meningssluten.'
                    : 'Prova att flytta en paus till precis före ”' + focus + '”. Hur förändras betydelsen?'}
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
            <button
              className="secondary"
              onClick={() => {
                setPhase('ready')
                window.scrollTo(0, 0)
              }}
            >
              <RotateCcw />
              Läs igen
            </button>
            {personal ? (
              <button className="primary" onClick={done}>
                Tillbaka till repliken
              </button>
            ) : (
              <Continue go={done} last={last} />
            )}
          </div>
        </>
      )}
    </>
  )
}
