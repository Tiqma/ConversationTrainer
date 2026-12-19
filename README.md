# Orda

En svensk webbapp för dig som redan talar flytande och vill bli mer precis, lyhörd och övertygande i samtal.

[Metod, litteratur och övningsförslag](docs/underlag.md)

## Träna

- **Dagens pass** binder ihop ett begrepp, en dialog och en högläsning. Ett nytt tema visas varje lokal kalenderdag i en cykel på 30 dagar.
- **Hitta rätt ord** börjar med en tanke. Försök ur minnet, ta en ledtråd eller jämför tre alternativ. Skriv sedan en ny mening. Ordbanken håller reda på nästa repetition.
- **Samtal i praktiken** har 30 situationer i sex sammanhang. Skriv två repliker, förfina varje svar och jämför med en modellreplik. Filtret *Fördjupning* tar fram sex övningar i att förklara komplexa begrepp.
- **Röst & tonfall** ger en uppskattning av lästempo, pauser och tonhöjdsvariation. Du kan också ta tiden själv utan mikrofon.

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

React, TypeScript och Vite. Typsnitten DM Sans och Newsreader levereras lokalt via Fontsource. Ikonerna kommer från Lucide. Illustrationerna är genererade för Orda.

| Fil | Ansvar |
| --- | --- |
| `src/words.ts`, `src/scenes.ts` | Ordförråd, dialoger och rösttexter. Varje index motsvarar ett tema. Lägg till nya teman sist för att bevara befintliga bokmärken. |
| `src/coach.ts` | Textanalys och återkoppling |
| `src/progress.ts` | Dagspass, veckor, sviter och repetitionsintervall |
| `src/audio.ts`, `src/Voice.tsx` | Ljudanalys och mikrofonens livscykel |
| `src/Practice.tsx`, `src/main.tsx`, `src/common.tsx` | Övningsflöden, navigering och gränssnitt |
| `tests/unit.test.mjs` | Innehållskontroller, exempelrepliker, återkoppling, ljud och repetition |
