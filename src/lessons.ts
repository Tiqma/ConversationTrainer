import { scenes } from './scenes.ts'
import { words } from './words.ts'
import type { Mode, Task } from './progress.ts'

// Only the original 30 entries are paired by position.
export const lessons = scenes.map((scene, i) => {
  const word = scene.term ? words.findIndex((w) => w.term === scene.term) : i
  if (word < 0) throw new Error('Saknat övningsord i ' + scene.title)
  return { scene, word, advanced: (i >= 24 && i < 30) || !!scene.advanced }
})
export const size = (mode: Mode) => (mode === 'word' ? words.length : scenes.length)
export function sessionFor(day: number): Task[] {
  const index = day % lessons.length
  return [
    { mode: 'word', index: lessons[index].word },
    { mode: 'scene', index },
    { mode: 'voice', index },
  ]
}
