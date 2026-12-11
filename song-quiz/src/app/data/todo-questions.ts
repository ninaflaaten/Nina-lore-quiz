import { QuizQuestion } from '../models/quiz';

/**
 * ============================================================
 *  TODO-SPØRSMÅL – fyll inn selv
 * ============================================================
 *
 * Alle spørsmål her har `todo: true` og blir HOPPET OVER i quizen.
 * Slik gjør du et spørsmål klart:
 *   1. Fyll inn prompt / subtitle / accept (eller options + correct).
 *   2. Slett linjen `todo: true`.
 *
 * Trenger du flere? Kopier en blokk og gi den en ny id.
 * Trenger du færre? Slett blokken.
 *
 * Typer:
 *   type: 'text'   → laget sier svaret, du skriver det inn (bruk accept: [...]).
 *   type: 'choice' → 4 svarfelt (bruk options: [A, B, C, D] og correct: 0–3).
 *
 * Lyd: legg mp3-filen i public/assets/ (eller bruk en som allerede ligger
 * i public/songs/) og sett media: { kind: 'audio', src: 'assets/fil.mp3' }.
 */
export const TODO_QUESTIONS: QuizQuestion[] = [
  // ---------- RUNDE 1 – Kjente filmreplikker ----------
  {
    id: 'r1-replikk-1',
    round: 1,
    type: 'text',
    prompt: 'Kjente filmreplikker: Hvilken film kommer sitatet fra?',
    subtitle: '«TODO: skriv sitatet her»',
    accept: ['TODO: filmtittel'],
    todo: true,
  },
  {
    id: 'r1-replikk-2',
    round: 1,
    type: 'text',
    prompt: 'Kjente filmreplikker: Hvilken film kommer sitatet fra?',
    subtitle: '«TODO: skriv sitatet her»',
    accept: ['TODO: filmtittel'],
    todo: true,
  },
  {
    id: 'r1-replikk-3',
    round: 1,
    type: 'text',
    prompt: 'Kjente filmreplikker: Hvilken film kommer sitatet fra?',
    subtitle: '«TODO: skriv sitatet her»',
    accept: ['TODO: filmtittel'],
    todo: true,
  },

  // ---------- RUNDE 3 – Hvem sang denne teksten? ----------
  {
    id: 'r3-tekst-1',
    round: 3,
    type: 'text',
    prompt: 'Hvem sang denne teksten?',
    subtitle: '«TODO: tekstlinje»',
    // Eller bruk lydklipp i stedet: media: { kind: 'audio', src: 'assets/TODO.mp3' },
    accept: ['TODO: artist'],
    todo: true,
  },
  {
    id: 'r3-tekst-2',
    round: 3,
    type: 'text',
    prompt: 'Hvem sang denne teksten?',
    subtitle: '«TODO: tekstlinje»',
    accept: ['TODO: artist'],
    todo: true,
  },

  // ---------- RUNDE 3 – Guilty pleasure-låter ----------
  {
    id: 'r3-guilty-1',
    round: 3,
    type: 'text',
    prompt: 'Guilty pleasure: TODO spørsmål',
    accept: ['TODO: svar'],
    todo: true,
  },
  {
    id: 'r3-guilty-2',
    round: 3,
    type: 'text',
    prompt: 'Guilty pleasure: TODO spørsmål',
    accept: ['TODO: svar'],
    todo: true,
  },

  // ---------- RUNDE 3 – 2000-bangers (lydklipp) ----------
  // Lagene gjetter sang og artist. Skriv begge i accept, f.eks.
  // acceptAll: [['sangtittel'], ['artist']] hvis begge må nevnes.
  {
    id: 'r3-banger-1',
    round: 3,
    type: 'text',
    prompt: '2000-bangers: Hvilken sang er dette, og hvem synger?',
    media: { kind: 'audio', src: 'assets/TODO-banger-1.mp3' },
    accept: ['TODO: sang'],
    answerText: 'TODO: Sang – Artist',
    todo: true,
  },
  {
    id: 'r3-banger-2',
    round: 3,
    type: 'text',
    prompt: '2000-bangers: Hvilken sang er dette, og hvem synger?',
    media: { kind: 'audio', src: 'assets/TODO-banger-2.mp3' },
    accept: ['TODO: sang'],
    answerText: 'TODO: Sang – Artist',
    todo: true,
  },
  {
    id: 'r3-banger-3',
    round: 3,
    type: 'text',
    prompt: '2000-bangers: Hvilken sang er dette, og hvem synger?',
    media: { kind: 'audio', src: 'assets/TODO-banger-3.mp3' },
    accept: ['TODO: sang'],
    answerText: 'TODO: Sang – Artist',
    todo: true,
  },
];
