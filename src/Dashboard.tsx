import {
  ArrowRight,
  ArrowUpRight,
  BookA,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Layers,
  Play,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useState } from 'react'
import { cap } from './coach.ts'
import { Art, categories, Listen, Save } from './common.tsx'
import { dayNo, modes, emptyDay, type Progress, type Task, type Mode } from './progress.ts'
import { sessionFor } from './lessons.ts'
import { words } from './words.ts'

type Props = {
  p: Progress
  today: string
  start: (tasks: Task[], daily: boolean, pos: number) => void
  free: (mode: Mode) => void
  explore: () => void
  save: (index: number) => void
}
export default function Dashboard({ p, today, start, free, explore, save }: Props) {
  const day = p.days[today] ?? emptyDay()
  const current = dayNo(p.start, today)
  const [offset, setOffset] = useState(0)
  const queue = sessionFor(current)
  const wi = (current + 3 + offset + words.length) % words.length
  const w = words[wi]
  return (
    <>
      <section className="hero">
        <div className="eyebrow">
          <Sparkles size={18} />
          Dagens pass
        </div>
        <h2>{day.steps === 3 ? 'Dagens pass är klart!' : 'Från tanke till ord'}</h2>
        <div className="meta">
          <span>
            <Clock3 />5 min
          </span>
          <i />
          <span>
            <Layers />
            {day.steps > 0 ? day.steps + ' av 3 klara' : '3 övningar'}
          </span>
        </div>
        <button className="primary" onClick={() => start(queue, true, day.steps % 3)}>
          <Play size={16} fill="currentColor" />
          {day.steps === 3 ? 'Gör om passet' : day.steps ? 'Fortsätt passet' : 'Starta passet'}
        </button>
      </section>
      <section>
        <div className="line section-title">
          <h2>Träna fritt</h2>
          <button className="textbtn" onClick={explore}>
            Alla övningar <ArrowRight />
          </button>
        </div>
        <div className="cards">
          {modes.map((mode) => (
            <button key={mode} className={'card ' + mode} onClick={() => free(mode)}>
              <Art mode={mode} />
              <span className="round">
                <ArrowUpRight />
              </span>
              <h3>{categories[mode].name}</h3>
              <p>{categories[mode].text}</p>
            </button>
          ))}
        </div>
      </section>
      <section className="panel today">
        <div className="line">
          <div className="eyebrow">
            <Sun size={18} />
            {offset ? 'Ur ordbanken' : 'Dagens ord'}
          </div>
          <div className="inline">
            <Save saved={p.saved.includes(wi)} onClick={() => save(wi)} />
            <button
              className="icon"
              aria-label="Föregående ord"
              onClick={() => setOffset((offset + words.length - 1) % words.length)}
            >
              <ChevronLeft />
            </button>
            <button
              className="icon"
              aria-label="Nästa ord"
              onClick={() => setOffset((offset + 1) % words.length)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="inline">
          <h2>{cap(w.term)}</h2>
          <Listen text={w.term} />
        </div>
        <div className="line">
          <p>{w.meaning}</p>
          <button className="textbtn" onClick={() => start([{ mode: 'word', index: wi }], false, 0)}>
            <BookA />
            Träna på ordet
          </button>
        </div>
        <p className="example">”{w.example}”</p>
      </section>
    </>
  )
}
