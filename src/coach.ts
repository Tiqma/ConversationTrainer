import type { Skill, Turn } from './scenes.ts'
import type { Word } from './words.ts'

export const normalize = (s: string) => s.normalize('NFC').trim().toLocaleLowerCase('sv-SE')
export const tokens = (s: string) => normalize(s).match(/[\p{L}\p{M}]+/gu) ?? []
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function checkWord(value: string, word: Word) {
  const cleaned = normalize(value).replace(/[.!?,]+$/, '')
  if (cleaned === word.term) return 'target'
  if (word.accept.includes(cleaned)) return 'related'
  return 'other'
}

type Rule = [RegExp, string, string]
const rules: Record<Skill, Rule> = {
  ask: [
    /(?:^|[ .!?])(?:vad|hur|vilk\w*|när|var|vem|varför|på vilket sätt|berätta|var någonstans) /,
    'Du öppnar för mer än ett ja eller nej.',
    'Börja med ”vad” eller ”hur” och låt den andra välja riktning.',
  ],
  listen: [
    /låter som|verkar|jag hör|jag uppfattar|känner|kände|förstår|du menar|stämmer|har jag|tolkar|är det så|är du |hört rätt|kan jag förstå|tänker du|menar du|jag anar|kan det vara/,
    'Du försöker fånga den andras upplevelse.',
    'Spegla det du hör med ”Det låter som …” och fråga om du förstått rätt.',
  ],
  nuance: [
    /\b(men|dock|fast|ändå|medan)\b|ändå|samtidigt|däremot|å andra|å ena|även om|trots|frågan är|å andra sidan|skilja|åtskillnad|visserligen|kan också|undantag|behöver inte/,
    'Du ger utrymme för en annan sida av saken.',
    'Hitta något ni delar. Lägg till din invändning med ”samtidigt” eller ”däremot”.',
  ],
  reason: [
    /eftersom|därför|för att|till exempel|bland annat|tänk på|skälet|anledningen|när |vilket|det gör|det innebär|annars|sedan |så att|risken|i och med|\bför /,
    'Du kopplar ihop flera led i resonemanget.',
    'Ge ett skäl som går att pröva. Prova att fortsätta din poäng med ”eftersom …”.',
  ],
  illustrate: [
    /när |en gång|minns|till exempel|härom|i går|igår|tänk |föreställ|brukar|som om|förra|precis|senast|första|sista|i morse|som att|raden |plötsligt|en dag|häromdagen|påminner/,
    'Du ger den som lyssnar en ingång till en konkret situation.',
    'Ta oss till ett ögonblick. Börja med ”Jag minns när …” och beskriv vad du såg eller hörde.',
  ],
  propose: [
    /kan |kunde |ska |skulle |föreslår|pröva|prova|boka|vi tar|om vi|jag tar|låt |testa|låt oss|jag gör|vi gör|vad sägs|mitt förslag|jag väntar/,
    'Du formulerar en möjlig väg framåt.',
    'Gör förslaget möjligt att besvara. Säg vem som kan göra vad och när.',
  ],
  boundary: [
    /jag |mig |mitt |min /,
    'Du utgår från ditt eget perspektiv.',
    'Sätt ord på vad du själv behöver, gärna med ”Jag behöver …”.',
  ],
  rethink: [
    /(?:^| )om |skulle|ändra|ompröv|ifall|förutsatt|tänka om|när |övertyga/,
    'Du lämnar utrymme att pröva din bedömning.',
    'Nämn ett villkor eller ett motexempel. Börja med ”Om det visade sig att …”.',
  ],
}

export function feedback(value: string, turn: Turn) {
  const s = normalize(value)
  const list = tokens(s)
  const [pattern, yes, change] = rules[turn.skill]
  const useful = new Set(list).size >= 3 && list.some((w) => /[aeiouyåäö]/.test(w))
  const topic = turn.pattern.test(s)
  const good = useful && topic && pattern.test(s)
  const strengths: string[] = []
  const advice: string[] = []
  const echoed = list.join(' ') === tokens(turn.line).join(' ')
  if (echoed)
    return {
      strengths,
      advice: ['Du upprepar hela repliken. Välj en detalj och ge den tillbaka med egna ord.', change],
    }
  const harsh = s.match(
    /du (?:fattar (?:inget|inte)|har (?:helt )?fel|är (?:en )?(?:idiot|dum|korkad)|gör alltid|gör aldrig)|håll käften|skitsnack|idiot|löjligt|vilken dum|du borde bara|det är ju uppenbart|skärp dig/,
  )
  if (harsh)
    advice.push(
      '”' +
        harsh[0] +
        '” riskerar att stänga samtalet. Beskriv i stället vad du reagerar på och hur du tolkar det.',
    )
  if (!useful)
    advice.push('Jag får inte grepp om din tanke än. Formulera en hel replik om det personen just sa.')
  if (!topic) advice.push('Gör kopplingen tydligare. ' + turn.focus + ' är en bra utgångspunkt.')
  if (!pattern.test(s) || !useful) advice.push(change)
  if (good && !harsh) strengths.push(yes)
  if (good && ['ask', 'listen'].includes(turn.skill) && !s.includes('?') && !s.includes('berätta'))
    advice.push('Runda av med en tydlig fråga så att den andra får ordet.')
  if (
    good &&
    turn.skill === 'boundary' &&
    !/kan |skulle |vill |behöver |önskar |fungerar|ber dig|går det/.test(s)
  )
    advice.push('Avsluta med ett konkret önskemål som den andra kan säga ja eller nej till.')
  if (
    good &&
    turn.skill === 'nuance' &&
    /men /.test(s) &&
    !/förstår|håller med|också|visst|poäng|håller med|tycker om|stämmer|sant|delar/.test(s)
  )
    advice.push('Gör medhållet tydligt innan du invänder. Vad i den andras resonemang är rimligt?')
  const hedge = list.filter((w) =>
    ['möjligen', 'kanske', 'eventuellt', 'förmodligen', 'antagligen', 'liksom', 'nog'].includes(w),
  )
  if (hedge.length >= 2)
    advice.push(
      'Du har flera osäkerhetsord, bland annat ”' +
        hedge.slice(0, 2).join('” och ”') +
        '”. Behåll det som bäst beskriver hur säker du är.',
    )
  const abstract = s.match(
    /med anledning av att|i nuläget|i syfte att|det föreligger|avseende|med avseende på/,
  )
  if (abstract) {
    const alternatives: Record<string, string> = {
      'med anledning av att': 'eftersom',
      'i nuläget': 'nu',
      'i syfte att': 'för att',
      'det föreligger': 'det finns',
      avseende: 'om',
      'med avseende på': 'när det gäller',
    }
    advice.push(
      'Prova ”' +
        alternatives[abstract[0]] +
        '” där du skrev ”' +
        abstract[0] +
        '”. Läs båda versionerna högt och välj den som passar personen framför dig.',
    )
  }
  const filler = s.match(
    /(?:^| )(typ|liksom|grejer|grej|saker|någonting|på något sätt|så där|alltså)(?=[ .,!?]|$)/,
  )
  if (filler)
    advice.push('Prova en version utan ”' + filler[1] + '”. Om det står för något konkret, namnge det.')
  if (s.split(/[.!?]/).some((t) => tokens(t).length > 26))
    advice.push('Ge huvudpoängen en egen mening. Lägg förklaringen efter en paus.')
  if ((s.match(/\?/g)?.length ?? 0) > 1)
    advice.push('Välj en fråga i taget. Flera frågor på rad kan göra det svårt att veta var man ska börja.')
  if (useful && topic && !strengths.length && !harsh) strengths.push('Du tar upp en detalj från situationen.')
  return { strengths, advice: advice.slice(0, 3) }
}

export function transferFeedback(value: string, word: Word) {
  const parts = tokens(value)
  const stems = tokens(word.term).map((w) => w.replace(/(?:a|ad|e)$/, ''))
  const contains = parts.some((_, i) => stems.every((stem, j) => parts[i + j]?.startsWith(stem)))
  if (!contains)
    return 'Jag hittar inte övningsordet. Skriv om meningen med ”' + word.term + '” eller en böjning av det.'
  if (new Set(parts).size < 5) return 'Lägg till en konkret situation. Vem pratar du med och vad har hänt?'
  if (parts.join(' ') === tokens(word.example).join(' '))
    return 'Prova ett annat exempel än mitt. Ta en händelse från din egen vardag.'
  return ''
}
