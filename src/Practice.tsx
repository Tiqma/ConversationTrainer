import { useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  CornerDownRight,
  Lightbulb,
  ListChecks,
  Mic,
  Pencil,
  RotateCcw,
  X,
} from 'lucide-react'
import { scenes, skills, type Scene } from './scenes.ts'
import { words, type Word } from './words.ts'
import { cap, checkWord, feedback, transferFeedback, tokens } from './coach.ts'
import { categories, Continue, Listen, Save } from './common.tsx'
import type { Task } from './progress.ts'
import Voice from './Voice.tsx'

function Recall({
  word,
  done,
  last,
  saved,
  save,
}: {
  word: Word
  done: (independent: boolean) => void
  last: boolean
  saved: boolean
  save: () => void
}) {
  const [guess, type] = useState('')
  const [hint, setHint] = useState(0)
  const [seenOptions, markOptions] = useState(false)
  const [choices, showChoices] = useState(false)
  const [answer, setAnswer] = useState('')
  const [attempted, tried] = useState(false)
  const [retry, setRetry] = useState('')
  const [sentence, write] = useState('')
  const [checked, check] = useState(false)
  const [index] = useState(() => Math.floor(Math.random() * 3))
  const options = word.options.slice()
  options.splice(index, 0, word.term)
  const match = checkWord(answer, word)
  const transfer = transferFeedback(sentence, word)
  const correct = match === 'target'
  const firstSound = word.term.slice(0, Math.min(3, word.term.length - 1))
  const submit = () => done(!hint && !seenOptions && !attempted && correct && checked && !transfer)
  const gap = word.clue.includes('_____')
  function guessWord(input: string) {
    if (!input) return
    if (!attempted && checkWord(input, word) !== 'target') {
      tried(true)
      setRetry(input)
      type('')
      setHint(1)
      showChoices(false)
    } else {
      setAnswer(input)
      setRetry('')
    }
  }
  return (
    <>
      <h1>Hitta rätt ord</h1>
      <p>
        {gap
          ? 'Fyll i luckan. Vilket ord har den här betydelsen?'
          : 'Vilket ord fångar tanken? Försök först utan hjälp.'}
      </p>
      <div className="quote word">
        <div>
          {gap && <p className="definition">{word.meaning}</p>}
          <blockquote>{word.clue}</blockquote>
        </div>
      </div>
      {!answer ? (
        <>
          {!choices ? (
            <form
              className="entry"
              onSubmit={(e) => {
                e.preventDefault()
                guessWord(guess.trim())
              }}
            >
              <input
                aria-label="Ditt ord"
                value={guess}
                onChange={(e) => type(e.target.value)}
                maxLength={70}
                autoComplete="off"
                placeholder="Skriv ditt ord …"
              />
              <button className="primary" disabled={!guess.trim()}>
                Kolla svaret <ArrowRight />
              </button>
            </form>
          ) : (
            <div className="actions options">
              {options.map((o) => (
                <button key={o} className="secondary" onClick={() => guessWord(o)}>
                  {o}
                </button>
              ))}
            </div>
          )}
          {hint > 0 && (
            <div className="hint" role="status">
              {retry && (
                <p>
                  {checkWord(retry, word) === 'related'
                    ? '”' + retry + '” ligger nära.'
                    : 'Du kan ha hittat ett annat uttryck.'}{' '}
                  Försök igen med ordet vi söker eller visa svaret.
                </p>
              )}
              Ordet börjar med <b>{firstSound}…</b> <Listen text={firstSound} />{' '}
              {(hint > 1 || retry) && (
                <p>
                  {gap ? '' : word.meaning} ({word.term.replaceAll(' ', '').length} bokstäver)
                </p>
              )}
            </div>
          )}
          <div className="actions minor">
            {hint < (gap ? 1 : 2) && !retry && (
              <button className="textbtn" onClick={() => setHint(hint + 1)}>
                <Lightbulb />
                {hint ? 'En ledtråd till' : 'Ledtråd'}
              </button>
            )}
            <button
              className="textbtn"
              onClick={() => {
                markOptions(true)
                showChoices(!choices)
              }}
            >
              {choices ? <Pencil /> : <ListChecks />}
              {choices ? 'Skriv själv' : 'Visa alternativ'}
            </button>
            <button className="textbtn" onClick={() => setAnswer('…')}>
              Visa svar
            </button>
          </div>
        </>
      ) : (
        <>
          <section className="answer" aria-live="polite">
            <div className="line">
              <div className="inline">
                <h2>{cap(word.term)}</h2>
                <Listen text={word.term} />
              </div>
              <Save saved={saved} onClick={save} />
            </div>
            <p>
              <strong>
                {correct
                  ? 'Mitt i prick! '
                  : match === 'related'
                    ? '”' + answer + '” ligger nära. '
                    : answer === '…'
                      ? 'Övningsordet är ”' + word.term + '”. '
                      : 'Du skrev ”' + answer + '”. Här söker vi ”' + word.term + '”. '}
              </strong>
              {word.meaning}
            </p>
            <p>{word.distinction}</p>
            <p className="example">”{word.example}”</p>
            {!correct && (
              <button
                className="textbtn"
                onClick={() => {
                  tried(true)
                  setAnswer('')
                  showChoices(false)
                  type('')
                  check(false)
                }}
              >
                <RotateCcw />
                Försök igen
              </button>
            )}
          </section>
          <h3>Använd ordet själv</h3>
          <label htmlFor="transfer">{word.transfer}</label>
          <textarea
            id="transfer"
            maxLength={450}
            rows={3}
            value={sentence}
            onChange={(e) => {
              write(e.target.value)
              check(false)
            }}
            placeholder="Skriv en egen mening …"
          />
          {checked && (
            <p role="status" className="hint">
              {transfer ||
                'Du har fått med ordet i en egen mening. Läs den högt. Skulle ett enklare ord tappa någon av nyanserna i förklaringen ovan?'}
            </p>
          )}
          <div className="actions">
            {sentence.trim() && !checked && (
              <button className="primary" onClick={() => check(true)}>
                Kontrollera ordet <Check />
              </button>
            )}
            {checked && !transfer ? (
              <Continue go={submit} last={last} />
            ) : (
              <button className="textbtn" onClick={submit}>
                Gå vidare utan egen mening <ArrowRight />
              </button>
            )}
          </div>
        </>
      )}
    </>
  )
}

const challenges: Record<Scene['turns'][number]['skill'], string> = {
  ask: 'Testa frågan högt. Skulle du själv vilja svara på den? Pröva att byta ut en allmän formulering mot en detalj du just hörde.',
  listen: 'Betona olika ord i din tolkning. Vilken version låter mest som en fråga som den andra får rätta?',
  nuance: 'Prova att vända på ordningen mellan medhåll och invändning. Vilken tanke får mest tyngd i slutet?',
  reason:
    'Tänk dig att du får följdfrågan ”Hur vet du det?”. Vilket exempel skulle göra ditt skäl lättare att pröva?',
  illustrate:
    'Pröva att ge samma bild i en enda mening. Vilken detalj behöver vara kvar för att scenen ska gå att se framför sig?',
  propose: 'Säg förslaget högt. Skulle den andra personen veta vad nästa steg blir om ni är överens?',
  boundary:
    'Säg samma sak en gång till, utan att förklara varför. Hörs det fortfarande både vad du vill och var din gräns går?',
  rethink: 'Byt perspektiv. Vilket konkret fynd skulle få någon som tycker tvärtom att tänka om?',
}

function Conversation({
  scene,
  done,
  last,
  rehearse,
}: {
  scene: Scene
  done: () => void
  last: boolean
  rehearse: (s: string) => void
}) {
  const [step, advance] = useState(0)
  const [value, setValue] = useState('')
  const [first, remember] = useState('')
  const [review, setReview] = useState(false)
  const [draft, setDraft] = useState('')
  const editor = useRef<HTMLTextAreaElement>(null)
  const turn = scene.turns[step]
  const count = tokens(value).length
  const { strengths, advice } = feedback(value, turn)
  const original = draft ? feedback(draft, turn) : null
  const resolved = original?.advice.filter((t) => !advice.includes(t)) ?? []
  const next = () => {
    if (step === 1) {
      done()
      return
    }
    remember(value)
    advance(1)
    setValue('')
    setDraft('')
    setReview(false)
    window.scrollTo(0, 0)
  }
  return (
    <>
      <h1>{scene.title}</h1>
      <p>
        {scene.area} · Replik {step + 1} av 2
      </p>
      {first && (
        <details>
          <summary>Föregående replik</summary>
          <p>”{scene.turns[0].line}”</p>
          <p>
            <strong>Du</strong>　{first}
          </p>
        </details>
      )}
      <div className="quote scene">
        <blockquote>”{turn.line}”</blockquote>
        <Listen text={turn.line} />
      </div>
      <label htmlFor="response">
        <strong>{skills[turn.skill]}</strong>
      </label>
      <textarea
        id="response"
        rows={3}
        maxLength={700}
        ref={editor}
        value={value}
        readOnly={review}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Vad säger du? Skriv som du skulle prata …"
      />
      {draft && (
        <details>
          <summary>Jämför med ditt första försök</summary>
          <p>{draft}</p>
        </details>
      )}
      {!review ? (
        <div className="actions">
          <button className="primary" disabled={!value.trim()} onClick={() => setReview(true)}>
            Få respons <ArrowRight />
          </button>
          <details className="tip">
            <summary>Jag hittar inte orden</summary>
            <p>
              Börja med det du vet. Beskriv sedan det du saknar ord för. <b>{turn.focus}</b> kan ge dig en
              ingång.
            </p>
          </details>
        </div>
      ) : (
        <>
          <section className="answer" aria-live="polite">
            <h3>Respons på din replik</h3>
            {resolved.length > 0 && strengths.length > 0 && (
              <p className="green">
                Du har bearbetat ditt svar. Jämför med första försöket och läs båda versionerna högt.
              </p>
            )}
            {strengths.map((t) => (
              <p className="point" key={t}>
                <Check />
                {t}
              </p>
            ))}
            {advice.slice(0, 2).map((t) => (
              <p className="point suggestion" key={t}>
                <CornerDownRight />
                {t}
              </p>
            ))}
            {!advice.length && (
              <p className="point">
                <CornerDownRight />
                {challenges[turn.skill]}
              </p>
            )}
            <details>
              <summary>Visa en exempelreplik</summary>
              <p className="example">
                ”{turn.model}” <Listen text={turn.model} />
              </p>
            </details>
            <small>
              Responsen följer språkregler för övningen. Andra formuleringar kan fungera lika bra.
            </small>
          </section>
          <div className="actions">
            <button
              className="secondary"
              onClick={() => {
                if (!draft) setDraft(value)
                setReview(false)
                editor.current?.focus()
              }}
            >
              <Pencil />
              Förfina svaret
            </button>
            {count >= 5 && count <= 65 && (
              <button className="secondary" onClick={() => rehearse(value.trim())}>
                <Mic />
                Öva högt
              </button>
            )}
            {step === 0 ? (
              <button className="primary" onClick={next}>
                Nästa replik <ArrowRight />
              </button>
            ) : (
              <Continue last={last} go={next} />
            )}
          </div>
        </>
      )}
    </>
  )
}

export type Run = { queue: Task[]; pos: number; daily: boolean }
type Props = {
  run: Run
  exit: () => void
  complete: (independent: boolean) => void
  again: () => void
  saved: number[]
  save: (index: number) => void
}
export default function Practice({ run, exit, complete, again, saved, save }: Props) {
  const [spoken, rehearse] = useState('')
  const revise = () => {
    window.speechSynthesis?.cancel()
    rehearse('')
    window.scrollTo(0, 0)
  }
  const task = run.queue[run.pos]
  const last = run.pos === run.queue.length - 1
  const done = () => complete(false)
  const label = run.daily
    ? 'Dagens pass'
    : run.queue.length > 1
      ? 'Ordträning'
      : categories[run.queue[0].mode].name
  if (!task)
    return (
      <main className="practice success">
        <div className="medal">
          <Check size={38} />
        </div>
        <h1>{run.daily ? 'Dagens pass är klart!' : 'Snyggt jobbat!'}</h1>
        <p>
          {run.queue.length === 1
            ? 'Du har gjort en övning.'
            : 'Du har gjort ' + run.queue.length + ' övningar.'}{' '}
          Dina framsteg är sparade i den här webbläsaren.
        </p>
        <div className="quote word">
          <h3>Ta med dig till nästa samtal</h3>
          <p>
            {run.daily || run.queue[0].mode === 'word'
              ? 'Hitta ett tillfälle att använda ”' +
                words[run.queue[0].index].term +
                '”. Beskriv först tanken med enklare ord om du kör fast.'
              : run.queue[0].mode === 'scene'
                ? 'Lyssna efter en detalj och ställ en följdfråga om just den innan du delar din egen erfarenhet.'
                : 'Låt det viktigaste ordet få ta lite mer tid. Pausa och ge den andra personen plats att svara.'}
          </p>
        </div>
        <div className="actions">
          <button className="secondary" onClick={exit}>
            Tillbaka
          </button>
          <button className="primary" onClick={again}>
            Träna vidare <ArrowUpRight />
          </button>
        </div>
      </main>
    )
  const { mode, index } = task
  return (
    <main className="practice" key={run.pos}>
      <div className="runbar">
        <button
          className="icon"
          aria-label={spoken ? 'Tillbaka till samtalet' : 'Tillbaka'}
          onClick={spoken ? revise : exit}
        >
          <ChevronLeft />
        </button>
        <strong>
          {label}
          {run.queue.length > 1 ? ' · ' + (run.pos + 1) + ' av ' + run.queue.length : ''}
        </strong>
        <button className="icon" aria-label="Avsluta övning" onClick={exit}>
          <X />
        </button>
      </div>
      {run.queue.length > 1 && (
        <div className="steps">
          {run.queue.map((_, i) => (
            <span key={i} className={i <= run.pos ? 'filled' : ''} />
          ))}
        </div>
      )}
      {mode === 'word' ? (
        <Recall
          word={words[index]}
          last={last}
          done={complete}
          save={() => save(index)}
          saved={saved.includes(index)}
        />
      ) : mode === 'scene' ? (
        <>
          <div hidden={!!spoken}>
            <Conversation
              scene={scenes[index]}
              last={last}
              done={done}
              rehearse={(s) => {
                rehearse(s)
                window.scrollTo(0, 0)
              }}
            />
          </div>
          {spoken && <Voice voice={spoken} done={revise} />}
        </>
      ) : (
        <Voice voice={scenes[index].voice} stress={scenes[index].stress} last={last} done={done} />
      )}
    </main>
  )
}
