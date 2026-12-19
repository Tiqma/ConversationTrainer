# Orda

En svensk webbapp för dig som redan talar flytande och vill bli mer precis, lyhörd och övertygande i samtal.

[Metod, litteratur och övningsförslag](docs/underlag.md)

## Träna

- **Dagens pass** binder ihop ett begrepp, en dialog och en högläsning. Ett nytt tema visas varje lokal kalenderdag i en cykel på 60 dagar.
- **Ordbanken** har 500 ord och uttryck i tio ämnen. Sök på ett ord, en betydelse eller ett exempel. Spara dina favoriter eller starta ett pass med upp till fem ord från ditt urval.
- **Hitta rätt ord** börjar med en tanke. Försök ur minnet, ta en ledtråd eller jämför tre alternativ. Skriv sedan en ny mening. Ordbanken håller reda på nästa repetition.
- **Samtal i praktiken** har 60 situationer i sex sammanhang. Skriv två repliker, förfina varje svar och jämför med en exempelreplik. Filtret *Fördjupning* tar fram 14 övningar i att förklara komplexa begrepp.
- **Röst & tonfall** ger en uppskattning av lästempo, pauser och tonhöjdsvariation. Öva med någon av de 60 texterna eller välj *Öva högt* efter responsen på din egen replik på 5–65 ord. Byt betoning och jämför två försök.

### När går klockan?

**Med mikrofon** väntar klockan på din röst. Tiden räknas från första till sista upptäckta röstljud. Under en paus står siffrorna stilla. Om du fortsätter räknas pausen in. När du har varit tyst i 2,5 sekunder visas resultatet automatiskt. Du kan trycka på *Stoppa och visa resultat* tidigare eller avmarkera automatiskt stopp före start om du behöver längre tankepauser. Tystnaden efter sista ordet räknas bort även om du stoppar själv.

**Utan mikrofon** börjar tiden när du trycker på *Ta tid utan mikrofon* och slutar när du trycker på stopp. I båda lägena finns en tidsgräns på 45 sekunder. Om mikrofonen inte uppfattar någon röst under de första 12 sekunderna stängs den av.

## Kör lokalt

Använd Node.js 22.18 eller senare och npm. Kör följande i projektmappen.

```sh
npm ci
npm run dev
```

Öppna adressen som Vite skriver ut. Mikrofonen kräver localhost eller HTTPS samt användarens tillåtelse. Uppläsning kräver en lokalt installerad svensk systemröst. Alla texter går att läsa utan ljud.

```sh
npm test
npm run build
npm run preview
```

Den byggda webbplatsen ligger i `dist/`. Den kan serveras statiskt över HTTPS, även i en underkatalog. Inga API-nycklar, databaser eller inloggningar behövs.

## Integritet och begränsningar

Web Audio analyserar korta ljudfönster i minnet. Ingen inspelning, molnbaserad taligenkänning eller uppladdning används. Mikrofonspåret stängs efter högst 45 sekunder, när du stoppar läsningen eller när du lämnar övningen. Tempo bygger på det förväntade antalet ord. Appen verifierar varken vilka ord du sa eller vilken känsla du uttryckte.

Skrivna svar behandlas i minnet enligt övningens språkregler. Dialogerna är författade i förväg. Regelbaserade förslag kan missa synonymer, ironi och sammanhang. Kontrollen av egna ordmeningar söker efter ordformen. Den avgör inte om hela meningen är grammatiskt eller semantiskt riktig.

Namn om du anger ett, veckomål, datum, nummer på gjorda övningar, repetitionsnivåer och bokmärken sparas i webbläsarens localStorage under nyckeln `orda-progress-1`. Data synkas inte mellan enheter. Rensa webbplatsdata för att ta bort dem.

## Projektstruktur

React, TypeScript och Vite. Typsnittet DM Sans levereras lokalt via Fontsource. Ikonerna kommer från Lucide. Illustrationerna är genererade för Orda.

| Fil | Ansvar |
| --- | --- |
| `src/words.ts`, `src/vocabulary.ts` | Ord, betydelser, ledtrådar, exempel och alternativ. Behåll ordningsföljden vid ändringar eftersom lokala bokmärken och repetitioner använder ordens index. |
| `src/scenes.ts`, `src/lessons.ts` | Dialoger, rösttexter och koppling mellan pass och övningsord. De första 30 passen behåller sina tidigare index. |
| `src/Bank.tsx`, `src/Dashboard.tsx` | Sökning, urval, översikt och dagens pass |
| `src/coach.ts` | Textanalys och återkoppling |
| `src/progress.ts` | Dagspass, veckor, sviter och repetitionsintervall |
| `src/audio.ts`, `src/Voice.tsx` | Ljudanalys och mikrofonens livscykel |
| `src/Practice.tsx`, `src/main.tsx`, `src/common.tsx` | Övningsflöden, navigering och gränssnitt |
| `tests/unit.test.mjs` | Innehållskontroller, exempelrepliker, återkoppling, ljud och repetition |
