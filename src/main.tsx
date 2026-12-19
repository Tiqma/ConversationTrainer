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
  Flame,
  LayoutGrid,
  Layers,
  CircleHelp,
  Settings2,
  UserRound,
  X,
  RefreshCw,
  Target,
  Menu,
  Search,
} from 'lucide-react'
import Bank, { type Shelf } from './Bank.tsx'
import Dashboard from './Dashboard.tsx'
import { lessons, size } from './lessons.ts'
import {
  dateKey,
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
import { normalize } from './coach.ts'
import { words } from './words.ts'
import { contexts } from './scenes.ts'
import { Art, categories } from './common.tsx'
import Practice, { type Run } from './Practice.tsx'
import './styles.css'

const pages = {
  oversikt: 'Översikt',
  ovningar: 'Övningar',
  ordbank: 'Ordbank',
  framsteg: 'Framsteg',
  metod: 'Om Orda',
}
const tabs = [LayoutGrid, Layers, BookOpen, ChartNoAxesColumn]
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
  const [query, search] = useState('')
  const matching = lessons
    .map((lesson, i) => ({ ...lesson, index: i }))
    .filter(
      ({ scene, word, advanced: deep }) =>
        (!advanced || deep) &&
        (area === scene.area || area === 'Alla sammanhang') &&
        normalize(
          [scene.title, scene.area, words[word].term, scene.voice, ...scene.turns.map((t) => t.line)].join(
            ' ',
          ),
        ).includes(normalize(query)),
    )
  return (
    <>
      <label className="search">
        <Search size={20} />
        <input
          aria-label="Sök övningar"
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder={'Sök bland ' + lessons.length + ' samtalspass'}
        />
      </label>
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
      <div className="line options-line">
        <label className="advanced">
          <input type="checkbox" checked={advanced} onChange={(e) => toggle(e.target.checked)} /> Fördjupning
          · förklara svåra begrepp med egna ord
        </label>
        <small aria-live="polite">{matching.length} pass</small>
      </div>
      {!matching.length && (
        <div className="panel empty">
          <p>Inga pass matchar dina val.</p>
          <button
            className="secondary"
            onClick={() => {
              toggle(false)
              select('Alla sammanhang')
              search('')
            }}
          >
            Rensa filter
          </button>
        </div>
      )}
      <div className="library">
        {matching.map(({ scene, index: id, word }) => (
          <div className="group" key={scene.title}>
            <div className="line">
              <h2>{scene.title}</h2>
              <small>{scene.area}</small>
            </div>
            {modes
              .filter((mode) => filter === 'all' || mode === filter)
              .map((mode) => {
                const index = mode === 'word' ? word : id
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
        ))}
      </div>
    </>
  )
}

type Shared = { p: Progress; today: string; start: (tasks: Task[]) => void; save: (index: number) => void }
function Stats({ p, today, settings, start }: Shared & { settings: () => void }) {
  const days = week(today)
  const count = days.filter((day) => p.days[day]).length
  const due = dueList(p, today)
  const total = Object.values(p.days)
  const n = streak(p, today)
  return (
    <>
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
                  {new Set(all).size} av {size(m)} unika · {all.length} totalt
                </small>
              </div>
              <progress value={new Set(all).size} max={size(m)} />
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
        tempo, pauser och tonhöjd. Efter responsen på en replik på 5–65 ord kan du välja <em>Öva högt</em> och
        träna med dina egna ord.
      </p>
      <p>
        Med mikrofon startar klockan vid det första röstljudet. När du tystnar stannar klockan. Om du
        fortsätter räknas pausen in. Efter 2,5 sekunders tystnad visas resultatet automatiskt. Du kan stänga
        av automatiken eller stoppa tidigare med knappen. Utan mikrofon mäts tiden från startknappen tills
        klockan stoppas.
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
  const [menu, open] = useState(false)
  const [shelf, setShelf] = useState<Shelf>('Alla')
  const [visit, refresh] = useState(0)
  const priorScroll = useRef(0)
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
  const days = week(today)
  const count = days.filter((day) => p.days[day]).length
  const n = streak(p, today)
  const due = dueList(p, today)
  const go = (dest: Page, section: Shelf = 'Alla') => {
    open(false)
    setShelf(section)
    refresh((i) => i + 1)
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
    if (!run) priorScroll.current = window.scrollY
    setRun({ queue, daily, pos })
    top()
  }
  const free = (mode: Mode, skip = -1) => {
    const seen = new Set(Object.values(p.days).flatMap((d) => d[mode]))
    const index =
      (mode === 'word' ? due.find((i) => i !== skip && !day.word.includes(i)) : undefined) ??
      (mode === 'word' ? words : lessons).findIndex((_, i) => !seen.has(i) && i !== skip)
    start([
      { mode, index: index < 0 ? (skip + 1 + (skip === -1 ? day[mode].length : 0)) % size(mode) : index },
    ])
  }
  const shared = { p, today, start, save }
  const exit = () => {
    setRun(null)
    window.speechSynthesis?.cancel()
    requestAnimationFrame(() => window.scrollTo(0, priorScroll.current))
  }
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') open(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  const profile = () => {
    open(false)
    goal()
  }
  return (
    <>
      {menu && <button className="scrim" onClick={() => open(false)} aria-label="Stäng meny" />}
      <aside className={menu ? 'open' : ''}>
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
        <nav aria-label="Huvudmeny">
          {(Object.keys(pages) as Page[]).slice(0, 4).map((key, i) => {
            const Icon = tabs[i]
            return (
              <a
                key={key}
                href={'#' + key}
                aria-current={page === key && (key !== 'ordbank' || shelf === 'Alla') ? 'page' : undefined}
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
          <div className="navbreak" />
          <button
            aria-pressed={page === 'ordbank' && shelf === 'Sparade'}
            onClick={() => go('ordbank', 'Sparade')}
          >
            <Bookmark />
            Sparade ord<small>{p.saved.length}</small>
          </button>
          <button
            aria-pressed={page === 'ordbank' && shelf === 'Att repetera'}
            onClick={() => go('ordbank', 'Att repetera')}
          >
            <RefreshCw />
            Repetition<small>{due.length}</small>
          </button>
        </nav>
        <button className="weekgoal" onClick={() => go('framsteg')}>
          <div className="line">
            <b>
              <Target size={18} /> Veckomål
            </b>
            <span>
              {count} / {p.goal}
            </span>
          </div>
          <div className="goaltrack">
            {Array.from({ length: p.goal }, (_, i) => (
              <span key={i} className={count > i ? 'filled' : ''} />
            ))}
          </div>
          <small>
            {count >= p.goal
              ? 'Veckomålet är nått!'
              : p.goal - count + ' ' + (p.goal - count === 1 ? 'träningsdag' : 'träningsdagar') + ' kvar'}
          </small>
        </button>
        <nav className="sidebottom" aria-label="Mer">
          <button onClick={() => go('metod')}>
            <CircleHelp />
            Metod & källor
          </button>
          <button onClick={profile}>
            <Settings2 />
            Inställningar
          </button>
        </nav>
      </aside>
      <div className="shell">
        <header className="wrap">
          <button
            className="icon mobile"
            aria-label="Öppna meny"
            aria-expanded={menu}
            onClick={() => open(true)}
          >
            <Menu />
          </button>
          {run ? <b>{run.daily ? 'Dagens pass' : 'Träning'}</b> : <h1>{pages[page]}</h1>}
          <div className="tools">
            <button
              className="streak"
              aria-label={n + ' dagar i rad, visa framsteg'}
              onClick={() => go('framsteg')}
            >
              <Flame size={21} />
              {n} {n === 1 ? 'dag' : 'dagar'}
            </button>
            <button className="profile" onClick={profile} aria-label="Profil och träningsmål">
              <span>{p.name ? p.name[0].toLocaleUpperCase('sv-SE') : <UserRound size={20} />}</span>
              <ChevronDown size={16} />
            </button>
          </div>
        </header>
        {!local && (
          <div role="alert" className="warn wrap">
            Lokal lagring är blockerad. Framstegen försvinner om du laddar om sidan.
          </div>
        )}
        {run && (
          <Practice
            run={run}
            saved={p.saved}
            save={save}
            exit={exit}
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
        )}
        <main className={'wrap ' + page} hidden={!!run} key={visit}>
          {page === 'oversikt' && (
            <Dashboard {...shared} start={start} free={free} explore={() => go('ovningar')} />
          )}
          {page === 'ovningar' && (
            <Library filter={filter} setFilter={setFilter} start={(task) => start([task])} p={p} />
          )}
          {page === 'ordbank' && <Bank {...shared} initial={shelf} onShelf={setShelf} />}
          {page === 'framsteg' && <Stats {...shared} settings={goal} />}
          {page === 'metod' && <Method />}
        </main>
      </div>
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
