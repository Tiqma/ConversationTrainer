import { useState } from 'react'
import { ArrowRight, Bookmark, ChevronLeft, ChevronRight, Search, Shuffle } from 'lucide-react'
import { cap, normalize } from './coach.ts'
import { dueList, type Progress, type Task } from './progress.ts'
import { topics, words } from './words.ts'
import { Listen, Save } from './common.tsx'

export type Shelf = 'Alla' | 'Sparade' | 'Att repetera'
const shelves: Shelf[] = ['Alla', 'Sparade', 'Att repetera']
const perPage = 12
const sorted = words.map((_, i) => i).sort((a, b) => words[a].term.localeCompare(words[b].term, 'sv'))

export default function Bank({
  p,
  today,
  save,
  start,
  initial,
  onShelf,
}: {
  p: Progress
  today: string
  save: (i: number) => void
  start: (queue: Task[]) => void
  initial: Shelf
  onShelf: (s: Shelf) => void
}) {
  const [query, search] = useState('')
  const [shelf, choose] = useState<Shelf>(initial)
  const [topic, filter] = useState('')
  const [number, jump] = useState(0)
  const due = dueList(p, today)
  const q = normalize(query)
  const found = sorted.filter((i) => {
    const w = words[i]
    return (
      (!topic || w.topic === topic) &&
      (shelf === 'Alla' || (shelf === 'Sparade' ? p.saved : due).includes(i)) &&
      normalize(w.term + ' ' + w.meaning + ' ' + w.example).includes(q)
    )
  })
  if (q) found.sort((a, b) => Number(words[b].term.startsWith(q)) - Number(words[a].term.startsWith(q)))
  const pages = Math.ceil(found.length / perPage)
  const page = Math.min(number, Math.max(0, pages - 1))
  const offset = page * perPage
  function train() {
    const candidates = found.slice()
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
    }
    candidates.sort((a, b) => Number(!!p.reviews[a]) - Number(!!p.reviews[b]))
    start(candidates.slice(0, 5).map((index) => ({ mode: 'word', index })))
  }
  function move(n: number) {
    jump(n)
    window.scrollTo(0, 0)
  }
  return (
    <>
      <div className="filters">
        <div className="choices">
          {shelves.map((t, i) => (
            <button
              key={t}
              aria-pressed={t === shelf}
              onClick={() => {
                choose(t)
                onShelf(t)
                jump(0)
              }}
            >
              {t} <small>{[words.length, p.saved.length, due.length][i]}</small>
            </button>
          ))}
        </div>
        {found.length > 0 && (
          <button className="primary" onClick={train}>
            <Shuffle />
            Öva på {Math.min(5, found.length)} ord
          </button>
        )}
      </div>
      <div className="searchbox">
        <label className="search">
          <Search size={19} />
          <input
            aria-label="Sök i ordbanken"
            type="search"
            autoComplete="off"
            placeholder="Sök ord, betydelse eller exempel"
            value={query}
            onChange={(e) => {
              search(e.target.value)
              jump(0)
            }}
          />
        </label>
        <select
          aria-label="Ämne"
          value={topic}
          onChange={(e) => {
            filter(e.target.value)
            jump(0)
          }}
        >
          <option value="">Alla ämnen</option>
          {topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      {found.length ? (
        <>
          <div className="line pagination">
            <span aria-live="polite">
              Visar {offset + 1}–{Math.min(offset + perPage, found.length)} av {found.length} ord
            </span>
            {pages > 1 && (
              <div className="inline">
                <button
                  className="icon"
                  aria-label="Föregående sida"
                  disabled={!page}
                  onClick={() => move(page - 1)}
                >
                  <ChevronLeft />
                </button>
                <select aria-label="Sida" value={page} onChange={(e) => move(Number(e.target.value))}>
                  {Array.from({ length: pages }, (_, i) => (
                    <option key={i} value={i}>
                      {i + 1} / {pages}
                    </option>
                  ))}
                </select>
                <button
                  className="icon"
                  aria-label="Nästa sida"
                  disabled={page === pages - 1}
                  onClick={() => move(page + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            )}
          </div>
          <div className="wordlist">
            {found.slice(offset, offset + perPage).map((i) => {
              const w = words[i]
              return (
                <article className="panel" key={i}>
                  <div className="line">
                    <small className="label">{w.topic}</small>
                    <Save saved={p.saved.includes(i)} onClick={() => save(i)} />
                  </div>
                  <div className="inline">
                    <h2>{cap(w.term)}</h2>
                    <Listen text={w.term} />
                  </div>
                  <p>{w.meaning}</p>
                  <p className="example">”{w.example}”</p>
                  <div className="line">
                    <button className="textbtn" onClick={() => start([{ mode: 'word', index: i }])}>
                      Träna <ArrowRight />
                    </button>
                    {p.reviews[i] && (
                      <small>{due.includes(i) ? 'Dags att repetera' : 'Repetera ' + p.reviews[i].due}</small>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
          {pages > 1 && (
            <div className="line pagination">
              <button disabled={!page} className="textbtn" onClick={() => move(page - 1)}>
                <ChevronLeft />
                Föregående
              </button>
              <span>
                {page + 1} / {pages}
              </span>
              <button disabled={page === pages - 1} className="textbtn" onClick={() => move(page + 1)}>
                Nästa
                <ChevronRight />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty panel">
          <Bookmark />
          <p>
            {q || topic
              ? 'Inga träffar. Prova ett annat sökord eller ämne.'
              : shelf === 'Sparade'
                ? 'Tryck på bokmärket vid ett ord så hamnar det här.'
                : 'Inga ord att repetera i dag. Övade ord kommer tillbaka tidigast i morgon.'}
          </p>
          <button
            className="secondary"
            onClick={() => {
              search('')
              filter('')
              choose('Alla')
              onShelf('Alla')
              jump(0)
            }}
          >
            Visa alla ord
          </button>
        </div>
      )}
    </>
  )
}
