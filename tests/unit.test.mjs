import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scenes, contexts } from '../src/scenes.ts'
import { words } from '../src/words.ts'
import { checkWord, feedback, transferFeedback } from '../src/coach.ts'
import { init, dayNo, week, streak, shift, dueList, record } from '../src/progress.ts'
import { lessons, sessionFor, size } from '../src/lessons.ts'
import { speechClock, pitchHz, estimate, pitchTip, paceTip } from '../src/audio.ts'

test('Alla pass har tre olika alternativ, två repliker och ett entydigt betonat ord', () => {
  assert.equal(words.length, 500)
  assert.equal(scenes.length, 60)
  assert.equal(words.length, new Set(words.map((w) => w.term)).size)
  assert.equal(scenes.length, new Set(scenes.map((s) => s.title)).size)
  for (const area of contexts) assert.equal(scenes.filter((s) => s.area === area).length, 10)
  scenes.forEach(({ voice, stress, turns }, i) => {
    assert.equal(new Set([words[lessons[i].word].term, ...words[lessons[i].word].options]).size, 3)
    assert.equal(turns.length, 2)
    assert.equal(voice.split(stress).length, 2)
    assert.ok(voice.match(/[\p{L}\p{M}]+/gu).includes(stress))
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

test('Ordbanken har fullständiga exempel, övningar och olika alternativ', () => {
  assert.equal(size('word'), 500)
  assert.equal(size('scene'), 60)
  assert.equal(size('voice'), 60)
  for (const [index, w] of words.entries()) {
    assert.match(w.term, /^[a-zåäöé ]+$/u)
    assert.equal(new Set([w.term, ...w.options]).size, 3, w.term)
    assert.equal(checkWord(w.term, w), 'target')
    assert.ok(w.example && w.topic && w.meaning && w.distinction && w.transfer)
    if (index >= 30) {
      assert.equal(w.clue.replace('_____', w.term), w.example)
      assert.ok(!w.clue.includes(w.term), w.clue)
      assert.ok(!w.meaning.toLowerCase().includes(w.term), w.meaning)
      assert.ok(!w.example.includes('~'))
      assert.ok(w.options.every((o) => words.some((item) => item.term === o)))
    }
  }
})
test('Alla 60 pass har sitt eget övningsord och båda replikerna', () => {
  assert.equal(new Set(lessons.map((l) => l.word)).size, 60)
  assert.equal(lessons.filter((l) => l.advanced).length, 14)
  for (let day = 0; day < 600; day++) {
    const [word, scene, voice] = sessionFor(day)
    assert.equal(scene.index, day % 60)
    assert.equal(scene.index, voice.index)
    assert.equal(word.index, lessons[scene.index].word)
    assert.equal(scenes[scene.index].turns.length, 2)
    if (day % 60 < 30) assert.equal(word.index, day % 60)
    else assert.equal(words[word.index].term, scenes[scene.index].term)
  }
})
test('Lyssnande belönas inte vid ett nedlåtande råd eller personangrepp', () => {
  const [listen, ask] = scenes[0].turns
  for (const text of [
    'Jag förstår att du är helt värdelös på ditt jobb, eller?',
    'Ryck upp dig, du har jobb!',
    'Jag hör att du borde ta jobbet.',
  ]) {
    assert.equal(feedback(text, listen).strengths.length, 0)
    assert.ok(feedback(text, listen).advice.length)
  }
  assert.equal(feedback('Varför kan du inte bara börja om från noll?', ask).strengths.length, 0)
  assert.ok(feedback('Det låter som du slits mellan två liv. Har jag fattat rätt?', listen).strengths.length)
  assert.match(feedback(listen.line, listen).advice.join(), /upprepar/)
})
test('Klockan väntar på tal, håller tiden i paus och avslutar bara efter sammanhängande tystnad', () => {
  const tone = (time) => ({ time, level: 0.1, pitch: 150 })
  const burst = (t) => Array.from({ length: 22 }, (_, i) => tone(t + i * 0.06))
  const frames = [tone(0.2), ...burst(3)]
  assert.equal(speechClock([tone(1)], 2).seconds, 0)
  assert.equal(speechClock([], 12).finished, false)
  const first = speechClock(frames, 5)
  assert.equal(first.finished, false)
  assert.ok(Math.abs(first.seconds - 1.32) < 0.001)
  frames.push(...burst(5))
  const resume = speechClock(frames, 6.45)
  assert.ok(Math.abs(resume.seconds - 3.32) < 0.001)
  assert.equal(resume.finished, false)
  frames.push(tone(8))
  assert.equal(speechClock(frames, 8.7).finished, false)
  assert.equal(speechClock(frames, 8.8).finished, true)
  assert.equal(estimate(15, 8.8, frames).seconds, resume.seconds)
  assert.equal(estimate(15, 8.8, frames).pauses, 1)
  assert.equal(estimate(15, 8.8, null).seconds, 8.8)
})

test('Korta ord kräver mer än bara en gemensam början', () => {
  const check = (term, text) =>
    transferFeedback(
      text,
      words.find((w) => w.term === term),
    )
  assert.match(check('etik', 'Hon satte en röd etikett på flaskan.'), /hittar inte/)
  assert.match(check('tes', 'Vi behöver göra ett test före helgen.'), /hittar inte/)
  assert.equal(check('tes', 'Hur skulle du försvara den tesen?'), '')
  assert.equal(check('precisera', 'Hon preciserade sin fråga på mötet.'), '')
  assert.equal(check('kluven', 'Vi var kluvna inför hans förslag.'), '')
  assert.equal(check('åta', 'Han åtog sig att leda mötet.'), '')
  for (const w of words)
    assert.equal(transferFeedback('Jag behöver förklara vad ' + w.term + ' betyder i sammanhanget.', w), '')
})
