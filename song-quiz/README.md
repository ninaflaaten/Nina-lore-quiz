# Nina Lore Quiz

Quiz for TV, styrt fra PC-en. Skjermen er laget for 1920×1080 og skaleres til TV-en.

## Kjøre quizen

```bash
cd song-quiz
npm install      # bare første gang på en ny maskin
npm start
```

Åpne http://localhost:4200 og sett nettleseren i fullskjerm (Ctrl+Cmd+F på Mac).

Quizen husker hvor dere er, så du kan laste inn siden på nytt midt i spillet.
START QUIZ i lobbyen starter på nytt fra spørsmål 1.

## Endre spørsmål

Alt innhold ligger i `src/app/data/quiz-data.ts`:

- **Spørsmål og svar** – `accept` er godkjente svar. Store/små bokstaver og tegnsetting
  ignoreres, og små skrivefeil godtas («Du mente kanskje …»). Tall må være helt riktige.
- **Bilder/gif-er** – legg filen i `public/assets/` og bruk `media: { kind: 'image', src: 'assets/fil.png' }`.
  `revealSrc` byttes inn når fasiten vises. Bruk bare a–z, tall, `_` og `-` i filnavn.
- **Plassholdere** – spørsmål med `todo: true` hoppes over. De ligger i `todo-questions.ts`.

Innstillinger øverst i `quiz-data.ts`:

| Innstilling | Hva den gjør |
|---|---|
| `DEFAULT_QUESTION_SECONDS` | Klokke per spørsmål (30). `0` = bare klokke i speedrundene. Et spørsmål kan overstyre med `tid`. |
| `SPEED_ROUND_SECONDS` | Sekunder per sang i gjett-sangen-rundene (20). |
| `ENABLE_ENGLISH_EMOJI_ROUND` | Slår den engelske bonusrunden av/på. |
| `DRINKING_MODE` / `SIPS_FOR_LEADER` | Drikkeleken: slurker på «Hvem leder» og Scream-fella. |
| `ROUNDS` | Rundene i den rekkefølgen de spilles (nummereres automatisk). |

## Styring under quizen

- **Flervalg:** klikk på svaret eller trykk 1–4.
- **Skriv inn:** skriv det laget sier og trykk Enter / SJEKK SVAR.
- **Feil svar:** klikk på laget som vil stjele, eller «Ingen». Hvert spørsmål kan bare stjeles én gang.
- **Neste:** trykk NESTE eller Enter. «Hopp over» øverst til høyre går videre uten poeng.

## Tester

```bash
npx ng test --watch=false
```

## Før festen

Skrivebordet ligger i iCloud. Høyreklikk på `Nina_lore_quiz` i Finder og velg
**«Behold nedlastet»**, ellers kan bildene lastes tregt.
