export type Mode = 'word' | 'scene' | 'voice'
export type Task = { mode: Mode; index: number }
export const modes: Mode[] = ['word', 'scene', 'voice']
export type RecordDay = { word: number[]; scene: number[]; voice: number[]; steps: number }
type Review = { due: string; level: number }
export type Progress = {
  saved: number[]
  days: Record<string, RecordDay>
  reviews: Record<number, Review>
  name: string
  goal: number
  start: string
}

export function dateKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function shift(day: string, n: number) {
  const d = new Date(day + 'T12:00')
  d.setDate(d.getDate() + n)
  return dateKey(d)
}
export function dayNo(start: string, today: string) {
  return Math.max(0, Math.round((Date.parse(today) - Date.parse(start)) / 86400000))
}
export function week(today: string) {
  const diff = (new Date(today + 'T12:00').getDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => shift(today, i - diff))
}
export const emptyDay = (): RecordDay => ({ word: [], scene: [], voice: [], steps: 0 })
export function init(today: string): Progress {
  return { saved: [], days: {}, reviews: {}, name: '', goal: 3, start: today }
}

export function dueList(p: Progress, today: string) {
  return Object.keys(p.reviews)
    .map(Number)
    .filter((i) => p.reviews[i].due <= today)
    .sort((a, b) => p.reviews[a].due.localeCompare(p.reviews[b].due))
}
export function record(
  p: Progress,
  today: string,
  task: Task,
  daily: boolean,
  independent: boolean,
): Progress {
  const { mode, index } = task
  const d = p.days[today] ?? emptyDay()
  const day = { ...d, [mode]: [...d[mode], index], steps: Math.min(3, d.steps + Number(daily)) }
  const reviews = { ...p.reviews }
  if (mode === 'word') {
    const prev = p.reviews[index]
    // Repeating the same successful item today should not skip tomorrow's recall.
    if (!independent || !prev || prev.due <= today) {
      const level = independent ? Math.min((prev?.level ?? 0) + 1, 5) : 0
      reviews[index] = { level, due: shift(today, [1, 1, 3, 7, 14, 30][level]) }
    }
  }
  return { ...p, reviews, days: { ...p.days, [today]: day } }
}
export function streak(p: Progress, today: string) {
  let day = p.days[today] ? today : shift(today, -1),
    n = 0
  while (p.days[day]) {
    n++
    day = shift(day, -1)
  }
  return n
}
