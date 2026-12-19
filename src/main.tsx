import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  Clock3,
  Flame,
  House,
  Layers,
  LibraryBig,
  Search,
  Sun,
  Sunrise,
  UserRound,
  X,
} from 'lucide-react'
import {
  dateKey,
  dayNo,
  dueList,
  emptyDay,
  init,
  modes,
  record,
  streak,
  week,
  type Mode,
  type Progress,
  type Task,
} from './progress.ts'
import { cap, normalize } from './coach.ts'
import { words } from './words.ts'
import { contexts, scenes } from './scenes.ts'
import { Art, categories, Listen, Save } from './common.tsx'
import Practice, { type Run } from './Practice.tsx'
import './styles.css'

const pages = {
  oversikt: 'Översikt',
  ovningar: 'Övningar',
  ordbank: 'Ordbank',
  framsteg: 'Framsteg',
  metod: 'Om Orda',
}
const tabs = [House, Layers, BookOpen, ChartNoAxesColumn]
type Page = keyof typeof pages
const storageKey = 'orda-progress-1'
function readPage(): Page {
  const page = location.hash.slice(1)
  return Object.hasOwn(pages, page) ? (page as Page) : 'oversikt'
}
function load(): Progress {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) return JSON.parse(saved)
  } catch {
    /* An active session still works without browser storage. */
  }
  return init(dateKey())
}
function top() {
  window.speechSynthesis?.cancel()
  window.scrollTo(0, 0)
}

function Library({
  filter,
  setFilter,
  start,
  p,
}: {
  filter: Mode | 'all'
  setFilter: (mode: Mode | 'all') => void
  start: (task: Task) => void
  p: Progress
}) {
  const [area, select] = useState('Alla sammanhang')
  const [advanced, toggle] = useState(false)
  return (
    <>
      <h1>Övningar</h1>
      <p>Välj ett sammanhang och öva på en sak i taget.</p>
      <div className="filters">
        <div className="choices">
          {(['all', ...modes] as const).map((m) => (
            <button key={m} aria-pressed={filter === m} onClick={() => setFilter(m)}>
              {m === 'all' ? 'Alla' : categories[m].name}
            </button>
          ))}
        </div>
        <select aria-label="Sammanhang" value={area} onChange={(e) => select(e.target.value)}>
          {['Alla sammanhang', ...contexts].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <label className="advanced">
        <input type="checkbox" checked={advanced} onChange={(e) => toggle(e.target.checked)} /> Fördjupning ·
        förklara svåra begrepp med egna ord
      </label>
      <div className="library">
        {scenes.map((scene, index) =>
          (!advanced || index >= 24) && (area === scene.area || area === 'Alla sammanhang') ? (
            <div className="group" key={scene.title}>
              <div className="line">
                <h2>{scene.title}</h2>
                <small>{scene.area}</small>
              </div>
              {modes
                .filter((mode) => filter === 'all' || mode === filter)
                .map((mode) => {
                  const complete = Object.values(p.days).some((d) => d[mode].includes(index))
                  return (
                    <button key={mode} className="row" onClick={() => start({ mode, index })}>
                      <div className={'tile ' + mode}>
                        <Art mode={mode} />
                      </div>
                      <div>
                        <b>{categories[mode].name}</b>
                        <span>
                          {mode === 'word'
                            ? words[index].clue
                            : mode === 'scene'
                              ? scene.turns[0].line
                              : scene.voice}
                        </span>
                      </div>
                      {complete && <Check className="green" aria-label="Genomförd" />}
                      <ArrowUpRight />
                    </button>
                  )
                })}
            </div>
          ) : null,
        )}
      </div>
    </>
  )
}

type Shared = { p: Progress; today: string; start: (tasks: Task[]) => void; save: (index: number) => void }
function Bank({ p, today, start, save }: Shared) {
  const [q, setQ] = useState('')
  const [tab, choose] = useState('Alla')
  const due = dueList(p, today)
  const found = words
    .map((_, i) => i)
    .filter(
      (i) =>
        (tab === 'Alla' || (tab === 'Sparade' ? p.saved : due).includes(i)) &&
        normalize(words[i].term + ' ' + words[i].meaning).includes(normalize(q)),
    )
    .sort((a, b) => words[a].term.localeCompare(words[b].term, 'sv'))
  return (
    <>
      <h1>Ordbank</h1>
      <p>Hitta ord efter betydelse, spara favoriter och repetera dem ur minnet.</p>
      <div className="filters">
        <div className="choices">
          {['Alla', 'Sparade', 'Att repetera'].map((t, i) => (
            <button key={t} aria-pressed={tab === t} onClick={() => choose(t)}>
              {t} · {[words.length, p.saved.length, due.length][i]}
            </button>
          ))}
        </div>
        <label className="search">
          <Search size={19} />
          <input
            aria-label="Sök i ordbanken"
            type="search"
            value={q}
            placeholder="Sök ord eller betydelse"
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
      </div>
      {found.length > 0 ? (
        <>
          <button
            className="secondary"
            onClick={() =>
              start(
                found
                  .slice()
                  .sort((a, b) => Number(!!p.reviews[a]) - Number(!!p.reviews[b]))
                  .slice(0, 5)
                  .map((index) => ({ mode: 'word', index })),
              )
            }
          >
            Öva på {Math.min(5, found.length)} ord <ArrowRight />
          </button>
          <div className="wordlist">
            {found.map((i) => (
              <article className="panel" key={i}>
                <div className="line">
                  <div className="inline">
                    <h2>{cap(words[i].term)}</h2>
                    <Listen text={words[i].term} />
                  </div>
                  <Save saved={p.saved.includes(i)} onClick={() => save(i)} />
                </div>
                <p>{words[i].meaning}</p>
                <p className="example">”{words[i].example}”</p>
                <div className="line">
                  <button className="textbtn" onClick={() => start([{ mode: 'word', index: i }])}>
                    Träna <ArrowRight />
                  </button>
                  {p.reviews[i] && (
                    <small>{due.includes(i) ? 'Dags att repetera' : 'Repetera ' + p.reviews[i].due}</small>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="empty panel">
          <Bookmark />
          <p>
            {q
              ? 'Inga träffar. Prova ett annat sökord.'
              : tab === 'Sparade'
                ? 'Tryck på bokmärket vid ett ord så hamnar det här.'
                : 'Inga ord att repetera i dag. När du övat på ett ord kommer det tillbaka tidigast i morgon.'}
          </p>
          <button
            className="secondary"
            onClick={() => {
              setQ('')
              choose('Alla')
            }}
          >
            Visa alla ord
          </button>
        </div>
      )}
    </>
  )
}

function Stats({ p, today, settings, start }: Shared & { settings: () => void }) {
  const days = week(today)
  const count = days.filter((day) => p.days[day]).length
  const due = dueList(p, today)
  const total = Object.values(p.days)
  const n = streak(p, today)
  return (
    <>
      <h1>Dina framsteg</h1>
      <p>Här ser du hur ofta du tränar och vilka övningar du har gjort.</p>
      <div className="panel">
        <div className="line">
          <h2>Veckans mål</h2>
          <button className="textbtn" onClick={settings}>
            Ändra mål
          </button>
        </div>
        <p>
          {count} av {p.goal} träningsdagar{count >= p.goal ? ' · Målet uppnått!' : ''}
        </p>
        <div className="week">
          {days.map((day, i) => (
            <div key={day} className={today === day ? 'current' : ''}>
              {['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön'][i]}
              <b className={p.days[day] ? 'done' : ''}>{p.days[day] ? <Check /> : Number(day.slice(-2))}</b>
            </div>
          ))}
        </div>
      </div>
      <div className="metrics">
        <div>
          <b>{n}</b>
          {n === 1 ? 'dag' : 'dagar'} i rad
        </div>
        <div>
          <b>{total.filter((d) => d.steps === 3).length}</b>klara dagspass
        </div>
        <div>
          <b>{Object.keys(p.reviews).length}</b>övade ord
        </div>
      </div>
      <div className="panel">
        <h2>Träningshistorik</h2>
        {modes.map((m) => {
          const all = total.flatMap((d) => d[m])
          return (
            <div key={m} className="stat">
              <div className="line">
                <b>{categories[m].name}</b>
                <small>
                  {new Set(all).size} av {scenes.length} unika · {all.length} totalt
                </small>
              </div>
              <progress value={new Set(all).size} max={scenes.length} />
            </div>
          )
        })}
      </div>
      {due.length > 0 && (
        <button className="primary" onClick={() => start(due.map((index) => ({ mode: 'word', index })))}>
          Repetera {due.length} ord <ArrowRight />
        </button>
      )}
      <p className="muted">
        Dina framsteg lagras bara i den här webbläsaren. Dina repliker och ditt tal sparas inte.
      </p>
    </>
  )
}

function Method() {
  return (
    <article className="reading">
      <h1>Så fungerar Orda</h1>
      <p>Öva på att få fram en precis tanke, anpassa den till någon annan och låta rösten bära poängen.</p>
      <h2>När ordet sitter på tungan</h2>
      <p>
        Beskriv först vad du menar. ”Jag vill gå, och samtidigt vill jag stanna.” Där har du redan förklarat
        vad det är att vara ambivalent. Säg gärna ordet högt och använd det senare i ett helt annat
        sammanhang.
      </p>
      <p>
        Prova ur minnet först. Ta en ledtråd om du fastnar.{' '}
        <a href="https://doi.org/10.1037/0278-7393.26.6.1378">James och Burke</a> studerade hur ljudlikhet kan
        hjälpa vid ordletande. I Orda kan du se början av ordet och få en förklaring. Ett ord du fått hjälp
        med återkommer nästa dag. Efter egna träffar med en ny mening glesas repetitionerna ut.
      </p>
      <h2>Ge den andra plats</h2>
      <p>
        Haka i en detalj. Byt ”Vad kul!” mot ”Vad var det som gjorde att det plötsligt kändes som hemma?”{' '}
        <a href="https://dash.harvard.edu/handle/1/35647952">Huang med flera</a> undersökte sambandet mellan
        följdfrågor och hur lyhörd man upplevs.{' '}
        <a href="https://www.hks.harvard.edu/publications/conversational-receptiveness-improving-engagement-opposing-views">
          Yeomans med flera
        </a>{' '}
        undersökte hur mottaglighet kan märkas även när man inte håller med.
      </p>
      <p>
        Övningarna lånar idéer från bland annat <em>Difficult Conversations</em>, <em>Getting to Yes</em> och{' '}
        <em>Made to Stick</em>. Leta efter behovet bakom ett krav, skilj det som hände från din tolkning och
        välj ett exempel som går att se framför sig.
      </p>
      <h2>Variera rösten med avsikt</h2>
      <p>
        Läs en replik med betoning på olika ord. ”Jag sa inte <em>nu</em>” handlar om tid. ”<em>Jag</em> sa
        inte nu” handlar om vem som sa något. Lyssna själv efter skillnaden. Mikrofonen ger grova mått på
        tempo, pauser och tonhöjd. Du kan alltid välja egen tidtagning.
      </p>
      <h2>Om responsen och din integritet</h2>
      <p>
        Dialogerna är skrivna i förväg. Lokala språkregler söker efter samtalsdrag och ord kopplade till
        situationen. De kan missa bra formuleringar och kan inte bedöma hela innebörden. Jämför därför med
        exemplet och din egen avsikt.
      </p>
      <p>
        Ingen inspelning görs. Bara dina inställningar, datum, övningsnummer, bokmärken och
        repetitionsintervall sparas lokalt. Uppläsning kräver en installerad svensk röst.
      </p>
      <a className="textbtn" href="https://github.com/Tiqma/ConversationTrainer/blob/main/docs/underlag.md">
        Läs hela forskningsunderlaget <ArrowUpRight />
      </a>
    </article>
  )
}

function App() {
  const [page, setPage] = useState(readPage)
  const [p, update] = useState(load)
  const [today, setToday] = useState(dateKey)
  const [filter, setFilter] = useState<Mode | 'all'>('all')
  const [run, setRun] = useState<Run | null>(null)
  const [local, storage] = useState(true)
  const dialog = useRef<HTMLDialogElement>(null)
  const goal = () => {
    dialog.current?.querySelector('form')?.reset()
    dialog.current?.showModal()
  }
  const day = p.days[today] ?? emptyDay()
  const dailyIndex = dayNo(p.start, today) % words.length
  const wordIndex = (dailyIndex + 3) % words.length
  const word = words[wordIndex]
  const n = streak(p, today)
  const due = dueList(p, today)
  const go = (dest: Page) => {
    setRun(null)
    setPage(dest)
    setFilter('all')
    if (readPage() !== dest) location.hash = dest
    top()
  }
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(p))
    } catch {
      storage(false)
    }
  }, [p])
  useEffect(() => {
    const onHash = () => {
      setRun(null)
      setPage(readPage())
      setFilter('all')
      top()
    }
    window.addEventListener('hashchange', onHash)
    const timer = setInterval(() => {
      if (!run) setToday(dateKey())
    }, 20000)
    return () => {
      window.removeEventListener('hashchange', onHash)
      clearInterval(timer)
    }
  }, [run])
  useEffect(() => {
    document.title = (run ? 'Träna' : pages[page]) + ' – Orda'
  }, [page, run])
  const save = (i: number) =>
    update({ ...p, saved: p.saved.includes(i) ? p.saved.filter((id) => id !== i) : [...p.saved, i] })
  const start = (queue: Task[], daily = false, pos = 0) => {
    setRun({ queue, daily, pos })
    top()
  }
  const free = (mode: Mode, skip = -1) => {
    const seen = new Set(Object.values(p.days).flatMap((d) => d[mode]))
    const index =
      (mode === 'word' ? due.find((i) => i !== skip && !day.word.includes(i)) : undefined) ??
      words.findIndex((_, i) => !seen.has(i) && i !== skip)
    start([
      { mode, index: index < 0 ? (skip + 1 + (skip === -1 ? day[mode].length : 0)) % words.length : index },
    ])
  }
  const shared = { p, today, start, save }
  return (
    <>
      <header>
        <div className="wrap header-inner">
          <a
            href="#oversikt"
            className="brand"
            onClick={(e) => {
              e.preventDefault()
              go('oversikt')
            }}
          >
            <img src="./orda.svg" alt="" />
            Orda
          </a>
          <nav>
            {(Object.keys(pages) as Page[]).slice(0, 4).map((key, i) => {
              const Icon = tabs[i]
              return (
                <a
                  key={key}
                  href={'#' + key}
                  aria-current={page === key ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault()
                    go(key)
                  }}
                >
                  <Icon />
                  {pages[key]}
                </a>
              )
            })}
          </nav>
          <div className="tools">
            <button
              className="streak"
              aria-label={n + ' dagar i rad, visa framsteg'}
              onClick={() => go('framsteg')}
            >
              <Flame size={22} strokeWidth={1.7} />
              {n} {n === 1 ? 'dag' : 'dagar'}
            </button>
            <button className="profile" onClick={goal} aria-label="Profil och träningsmål">
              <span>{p.name ? p.name[0].toLocaleUpperCase('sv-SE') : <UserRound size={20} />}</span>
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </header>
      {!local && (
        <div role="alert" className="warn wrap">
          Lokal lagring är blockerad. Framstegen försvinner om du laddar om sidan.
        </div>
      )}
      {run ? (
        <Practice
          run={run}
          saved={p.saved}
          save={save}
          exit={() => {
            setRun(null)
            top()
          }}
          complete={(independent) => {
            update(record(p, today, run.queue[run.pos], run.daily, independent))
            setRun({ ...run, pos: run.pos + 1 })
            top()
          }}
          again={() => {
            const prev = run.queue.at(-1)!
            if (run.daily) go('ovningar')
            else free(prev.mode, prev.index)
          }}
        />
      ) : (
        <main className={'wrap ' + page}>
          {page === 'oversikt' && (
            <>
              <section className="hero">
                <div className="copy">
                  <div className="eyebrow">
                    <Sunrise strokeWidth={2.2} />
                    Dagens pass
                  </div>
                  <h1>
                    Från tanke till{' '}
                    <em>
                      ord
                      <svg viewBox="0 0 110 12" preserveAspectRatio="none" aria-hidden>
                        <path d="M2 10 Q44 -2 108 5 Q110 6 107 7 Q54 4 3 12Z" />
                      </svg>
                    </em>
                  </h1>
                  <p>
                    {day.steps === 3
                      ? 'Dagens tre övningar är klara. Fortsätt i din egen takt eller kom tillbaka i morgon.'
                      : 'Träna på att hitta rätt ord, uttrycka dig nyanserat och tala med större säkerhet.'}
                  </p>
                  <div className="hero-bottom">
                    <button
                      className="primary"
                      onClick={() =>
                        start(
                          modes.map((mode) => ({ mode, index: dailyIndex })),
                          true,
                          day.steps % 3,
                        )
                      }
                    >
                      {day.steps === 3 ? 'Gör om passet' : day.steps ? 'Fortsätt passet' : 'Starta passet'}
                      <ArrowRight />
                    </button>
                    <span>
                      <Clock3 />
                      {day.steps > 0 && day.steps < 3 ? (
                        day.steps + ' av 3 klara'
                      ) : (
                        <>
                          5 min <i /> 3 övningar
                        </>
                      )}
                    </span>
                  </div>
                </div>
                <img className="hero-art" src="./samtal.webp" alt="" fetchPriority="high" />
              </section>
              <section>
                <div className="line section-title">
                  <h2>Träna fritt</h2>
                  <button className="textbtn" onClick={() => go('ovningar')}>
                    Alla övningar <ArrowRight />
                  </button>
                </div>
                <div className="cards">
                  {modes.map((mode) => (
                    <button key={mode} className={'card ' + mode} onClick={() => free(mode)}>
                      <Art mode={mode} />
                      <span className="round">
                        <ArrowUpRight size={21} />
                      </span>
                      <h3>{categories[mode].name}</h3>
                      <p>{categories[mode].text}</p>
                    </button>
                  ))}
                </div>
              </section>
              {due.length > 0 && (
                <section className="panel line">
                  <b>{due.length} ord att repetera</b>
                  <button
                    className="textbtn"
                    onClick={() => start(due.map((index) => ({ mode: 'word', index })))}
                  >
                    Repetera <ArrowRight />
                  </button>
                </section>
              )}
              <section className="today panel">
                <div className="eyebrow">
                  <Sun />
                  Dagens ord
                </div>
                <div className="inline">
                  <h2>{cap(word.term)}</h2>
                  <Listen text={word.term} />
                </div>
                <p>{word.meaning}</p>
                <Save saved={p.saved.includes(wordIndex)} onClick={() => save(wordIndex)} />
              </section>
            </>
          )}
          {page === 'ovningar' && (
            <Library filter={filter} setFilter={setFilter} start={(task) => start([task])} p={p} />
          )}
          {page === 'ordbank' && <Bank {...shared} />}
          {page === 'framsteg' && <Stats {...shared} settings={goal} />}
          {page === 'metod' && <Method />}
        </main>
      )}
      {!run && (
        <footer className="wrap">
          <span>Orda · Samtalsträning</span>
          <button onClick={() => go('metod')}>
            <LibraryBig size={17} /> Metod & källor
          </button>
        </footer>
      )}
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close()
        }}
      >
        <form
          method="dialog"
          key={p.name + p.goal}
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            dialog.current?.close()
            update({ ...p, name: String(data.get('name')).trim(), goal: Number(data.get('goal')) })
          }}
        >
          <div className="line">
            <h2>Din profil</h2>
            <button className="icon" aria-label="Stäng" type="button" onClick={() => dialog.current?.close()}>
              <X />
            </button>
          </div>
          <label>
            Namn <small>(valfritt)</small>
            <input
              name="name"
              defaultValue={p.name}
              autoComplete="off"
              maxLength={32}
              placeholder="Ditt namn"
            />
          </label>
          <label>
            Träningsmål per vecka
            <select name="goal" defaultValue={p.goal}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'dag' : 'dagar'}
                </option>
              ))}
            </select>
          </label>
          <p className="muted">Sparas bara i den här webbläsaren.</p>
          <button className="primary">
            Spara inställningar <Check />
          </button>
        </form>
      </dialog>
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
