import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scenes, contexts } from '../src/scenes.ts'
import { words } from '../src/words.ts'
import { checkWord, feedback, transferFeedback } from '../src/coach.ts'
import { init, dayNo, week, streak, shift, dueList, record } from '../src/progress.ts'
import { pitchHz, estimate, pitchTip, paceTip } from '../src/audio.ts'

test('Alla pass har tre olika alternativ, två repliker och ett entydigt betonat ord', () => {
  assert.equal(words.length, scenes.length)
  assert.equal(words.length, new Set(words.map((w) => w.term)).size)
  assert.equal(scenes.length, new Set(scenes.map((s) => s.title)).size)
  for (const area of contexts) assert.ok(scenes.filter((s) => s.area === area).length >= 4)
  scenes.forEach(({ voice, stress, turns }, i) => {
    assert.equal(new Set([words[i].term, ...words[i].options]).size, 3)
    assert.equal(turns.length, 2)
    assert.equal(voice.split(stress).length, 2)
  })
})
test('Ett närliggande ord räknas inte som självständig återkallning av målordet', () => {
  assert.equal(checkWord('  AMBIVALENT. ', words[0]), 'target')
  assert.equal(checkWord('KLUVEN', words[0]), 'related')
  assert.equal(checkWord('likgiltig', words[0]), 'other')
  assert.match(transferFeedback('Jag känner mig kluven just nu.', words[0]), /hittar inte/)
  assert.equal(transferFeedback('De var ambivalenta inför det nya förslaget.', words[0]), '')
})
test('Alla modellrepliker uppfyller sina egna kriterier', () => {
  for (const scene of scenes)
    for (const t of scene.turns) {
      const f = feedback(t.model, t)
      assert.ok(f.strengths.length)
      assert.deepEqual(f.advice, [], t.model)
    }
})
test('Återkoppling skiljer på avfärdande, vagt och lyhört språk', () => {
  const [listen, ask] = scenes[0].turns
  assert.match(feedback('Du fattar inget.', listen).advice.join(), /stänga/)
  assert.match(feedback('ok', listen).advice.join(), /hel replik/)
  assert.match(feedback('Jag tycker inte heller om bilar.', ask).advice.join(), /noll igen/)
  assert.match(feedback('Ska du flytta? När då?', ask).advice.join(), /fråga i taget/)
})
test('Intervall för ord förlängs bara på en ny repetitionsdag', () => {
  const today = '2026-03-28',
    task = { mode: 'word', index: 0 }
  let p = record(init(today), today, task, true, true)
  const tomorrow = shift(today, 1)
  assert.equal(p.reviews[0].due, tomorrow)
  assert.deepEqual(dueList(p, today), [])
  assert.deepEqual(dueList(p, tomorrow), [0])
  p = record(p, today, task, false, true)
  assert.equal(p.reviews[0].level, 1)
  p = record(p, tomorrow, task, true, true)
  assert.equal(p.reviews[0].due, '2026-04-01')
  p = record(p, tomorrow, task, false, false)
  assert.equal(p.reviews[0].level, 0)
  assert.equal(p.reviews[0].due, '2026-03-30')
  assert.equal(streak(p, tomorrow), 2)
  assert.equal(streak(p, '2026-04-01'), 0)
  assert.equal(dayNo(today, '2026-04-01'), 4)
  assert.equal(week(tomorrow)[0], '2026-03-23')
})
test('Fria övningar fyller inte dagspasset', () => {
  let p = init('2026-10-25')
  for (const mode of ['word', 'scene', 'voice']) p = record(p, p.start, { mode, index: 1 }, false, false)
  assert.equal(p.days[p.start].steps, 0)
  assert.equal(p.days[p.start].voice.length, 1)
})
test('Tonhöjd följer syntetiska ljud med olika frekvenser', () => {
  for (const sr of [44100, 48000, 96000])
    for (const f of [90, 130, 220, 330, 420]) {
      const samples = Float32Array.from(
        { length: 4096 },
        (_, i) => 0.3 * Math.sin((2 * Math.PI * f * i) / sr),
      )
      assert.ok(Math.abs(pitchHz(samples, sr) - f) < 3)
    }
  assert.equal(pitchHz(new Float32Array(4096), 48000), 0)
})
test('Tysta ändar klipps bort och ett långt uppehåll räknas', () => {
  const frames = Array.from({ length: 160 }, (_, i) => ({
    time: i * 0.06,
    pitch: i % 2 ? 200 : 250,
    level: i < 10 || i >= 150 || (i >= 60 && i < 80) ? 0 : 0.1,
  }))
  const result = estimate(18, 9.6, frames)
  assert.equal(result.pauses, 1)
  assert.equal(result.rate, 129)
  assert.ok(result.pitchRange > 3 && result.pitchRange < 4)
  assert.equal(estimate(18, 5, []), null)
  assert.equal(estimate(18, 8, null).pitchRange, null)
  assert.match(paceTip(90), /lugnt/)
  assert.match(paceTip(180), /högt/)
  assert.match(pitchTip(null, 'rätt'), /inte att mäta/)
})

test('Tvåordstermer och en naturlig böjning fungerar i egna meningar', () => {
  const concept = words.find((w) => w.term === 'kognitiv dissonans')
  assert.equal(
    transferFeedback(
      'Jag känner igen den kognitiva dissonansen när jag själv bryter mot mina ideal.',
      concept,
    ),
    '',
  )
  assert.match(transferFeedback('Jag vill förklara vad en dissonans är.', concept), /hittar inte/)
})
test('Överflödiga reservationer, kanslispråk och upprepningar får specifika råd', () => {
  const t = scenes[0].turns[0]
  assert.match(feedback(t.line, t).advice.join(), /upprepar/)
  assert.match(
    feedback('Du verkar kanske vara lite kluven i nuläget, är det möjligen så?', t).advice.join(),
    /osäkerhetsord.*i nuläget/,
  )
})
