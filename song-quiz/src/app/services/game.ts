import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { QuizQuestion, QuizRound, QuizTeam, TeamPicture } from '../models/quiz';
import { DEFAULT_QUESTION_SECONDS, ROUNDS, TEAM_COLORS, TEAM_IMAGES, TeamColor, getPlayableQuestions } from '../data/quiz-data';
import { AnswerService } from './answer';
import { SoundService } from '../components/sound';

/**
 * answer = laget som har tur svarer
 * steal  = feil svar, velg hvem som stjeler
 * done   = spørsmålet er avgjort (riktig, eller ingen fikk poeng)
 * leader = «Hvem leder»-skjermen etter en runde
 * final  = sluttresultat
 */
export type Phase = 'answer' | 'steal' | 'done' | 'leader' | 'final';

export type TextResult = 'empty' | 'correct' | 'almost' | 'wrong' | 'ignored';

export const MAX_TEAMS = 6;

@Injectable({
  providedIn: 'root',
})
export class GameService {
  private readonly answerService = inject(AnswerService);
  private readonly sound = inject(SoundService);

  private nextTeamId = 1;

  readonly teams = signal<QuizTeam[]>([]);
  readonly questions = signal<QuizQuestion[]>(getPlayableQuestions());

  readonly index = signal(0);
  /** Øker for hvert nytt spørsmål. Bestemmer hvilket lag som har tur. */
  readonly turnCounter = signal(0);

  readonly phase = signal<Phase>('answer');
  readonly activeTeamId = signal<number | null>(null);
  readonly stealing = signal(false);
  /** Lag som allerede har prøvd seg på dette spørsmålet. */
  readonly tried = signal<number[]>([]);
  /** Flervalg: rekkefølgen svaralternativene vises i (indekser i options). Blandes for hvert spørsmål. */
  readonly optionOrder = signal<number[]>([]);
  /** Flervalg: svaralternativer som er valgt og var feil. */
  readonly wrongOptions = signal<number[]>([]);
  readonly winnerId = signal<number | null>(null);
  readonly lastAnswer = signal('');
  readonly lastPenalty = signal<{ teamId: number; points: number; drink?: string } | null>(null);
  /** Svaret var nesten riktig stavet (godkjent, men vis «Du mente kanskje …»). */
  readonly almost = signal(false);
  readonly revealed = signal(false);
  /** prank: 0 = ser ut som et vanlig spørsmål («oppgaven»), 1 = PRANK!-skjerm, 2 = det egentlige spørsmålet. */
  readonly prankStep = signal(2);
  /** Speedrunde: tidspunktet (ms) klokka går ut. null = ingen klokke. */
  readonly deadline = signal<number | null>(null);
  /** Millisekunder igjen når klokka er satt på pause (null = ikke pause). */
  readonly pausedMs = signal<number | null>(null);
  /** Speedrunde: «SPEEDRUNDE!»-introen vises (før første sang i runden). */
  readonly speedIntro = signal(false);
  /** Speedrunde: tiden gikk ut før noen svarte riktig. */
  readonly timedOut = signal(false);

  /** prank: laget klarte faktisk «oppgaven» (alle 7 fjell). */
  readonly prankWon = signal(false);
  /** Hvilket bilde i media.steps som vises. */
  readonly step = signal(0);
  readonly leaderRound = signal<number | null>(null);

  readonly question = computed<QuizQuestion | undefined>(() => this.questions()[this.index()]);

  readonly round = computed<QuizRound | undefined>(() => {
    const question = this.question();
    return question ? findRound(question.round) : undefined;
  });

  readonly rounds = computed(() => {
    const numbers = new Set(this.questions().map((question) => question.round));
    return ROUNDS.filter((round) => numbers.has(round.number));
  });

  readonly turnTeam = computed<QuizTeam | undefined>(() => {
    const teams = this.teams();
    return teams.length ? teams[this.turnCounter() % teams.length] : undefined;
  });

  readonly activeTeam = computed(() => this.findTeam(this.activeTeamId()));
  readonly winner = computed(() => this.findTeam(this.winnerId()));

  /** Lag som kan stjele: har ikke prøvd ennå og svarer ikke nå. */
  readonly stealers = computed(() => {
    const tried = this.tried();
    const active = this.activeTeamId();
    return this.teams().filter((team) => team.id !== active && !tried.includes(team.id));
  });

  readonly ranking = computed(() => [...this.teams()].sort((a, b) => b.score - a.score));

  readonly leaders = computed(() => {
    const teams = this.teams();
    if (!teams.length) {
      return [];
    }
    const top = Math.max(...teams.map((team) => team.score));
    return teams.filter((team) => team.score === top);
  });

  /** Id-ene til spørsmål som noen har svart riktig på (for oppfølgingsspørsmål). */
  readonly correctIds = signal<string[]>([]);

  /** Indeksen til neste spørsmål som skal spilles (hopper over oppfølgere som ikke er låst opp). */
  readonly nextIndex = computed(() => {
    const questions = this.questions();
    const correct = this.correctIds();
    let i = this.index() + 1;
    while (i < questions.length && questions[i].onlyIfCorrect && !correct.includes(questions[i].onlyIfCorrect!)) {
      i++;
    }
    return i;
  });

  /** Er dette siste spørsmål i runden? */
  readonly isLastInRound = computed(() => {
    const current = this.question();
    const next = this.questions()[this.nextIndex()];
    return !!current && (!next || next.round !== current.round);
  });

  readonly isLastQuestion = computed(() => this.nextIndex() >= this.questions().length);

  constructor() {
    // Hent forrige tilstand, så en omlasting av siden fortsetter på samme spørsmål.
    this.restore();
    effect(() => this.save());
    this.preloadMedia();
  }

  // ---------------- Forhåndslasting av bilder ----------------

  private readonly preloaded = new Set<string>();
  /** Holder på bildene så nettleseren beholder dem i minnet. */
  private readonly preloadedImages: HTMLImageElement[] = [];

  /**
   * Laster alle bilder/gif-er i quizen i bakgrunnen, med spørsmålene som kommer
   * nærmest først. Da ligger de klare når spørsmålet vises.
   */
  preloadMedia(): void {
    if (typeof Image === 'undefined') {
      return;
    }
    const questions = this.questions();
    const from = this.index();
    const ordered = [...questions.slice(from), ...questions.slice(0, from)];
    const queue = ordered
      .flatMap((question) => {
        const media = question.media;
        if (!media || media.kind === 'audio') {
          return [];
        }
        return [media.src, ...(media.images ?? []), ...(media.steps ?? []), media.revealSrc, media.overlaySrc, media.sticker];
      })
      .filter((src): src is string => !!src && !this.preloaded.has(src));

    const unique = [...new Set(queue)];
    unique.forEach((src) => this.preloaded.add(src));

    // Maks 3 samtidig, så det nærmeste spørsmålet ikke må vente på alt det andre.
    const next = () => {
      const src = unique.shift();
      if (!src) {
        return;
      }
      const image = new Image();
      image.onload = image.onerror = () => next();
      image.src = src;
      this.preloadedImages.push(image);
    };
    for (let i = 0; i < 3; i++) {
      next();
    }
  }

  // ---------------- Lag (lobby) ----------------

  /** Lagfargene ingen har tatt ennå. */
  readonly freeColors = computed(() =>
    TEAM_COLORS.filter((color) => !this.teams().some((team) => team.pic.bg === color.bg)),
  );

  /**
   * Legg til et lag. Det får fargen som er valgt (ellers neste ledige) og en tilfeldig, ubrukt emoji.
   * Turrekkefølgen = rekkefølgen lagene legges til i.
   */
  addTeam(rawName: string, color?: TeamColor): string | null {
    const name = rawName.trim();
    const teams = this.teams();

    if (!name) {
      return 'Skriv inn et lagnavn først.';
    }
    if (teams.length >= MAX_TEAMS) {
      return 'Det er allerede 6 lag.';
    }
    if (teams.some((team) => team.name.toLowerCase() === name.toLowerCase())) {
      return 'Det laget finnes allerede.';
    }

    const free = this.freeColors();
    const { bg } = free.find((option) => option.bg === color?.bg) ?? free[0] ?? TEAM_COLORS[0];

    const id = this.nextTeamId++;
    const pic = this.drawPicture({ key: `team-${id}`, name, bg });

    this.teams.set([...teams, { id, name, score: 0, pic }]);
    return null;
  }

  removeTeam(id: number): void {
    this.teams.update((teams) => teams.filter((team) => team.id !== id));
  }

  /** Tøm lobbyen for lag. */
  clearTeams(): void {
    this.teams.set([]);
  }

  /** Shuffle: nytt tilfeldig bilde av samme type (emoji eller emoji-bilde) som ingen andre har. */
  shuffleTeamPicture(id: number): void {
    this.teams.update((teams) =>
      teams.map((team) => {
        if (team.id !== id) {
          return team;
        }
        return { ...team, pic: this.drawPicture(team.pic) };
      }),
    );
  }

  /** Trekk et tilfeldig lagbilde som ingen av lagene har (heller ikke laget selv, ved shuffle). */
  private drawPicture(pic: Pick<TeamPicture, 'key' | 'name' | 'bg'>, teams = this.teams()): TeamPicture {
    const free = TEAM_IMAGES.filter((src) => !teams.some((team) => team.pic.src === src));
    const src = free[Math.floor(Math.random() * free.length)] ?? TEAM_IMAGES[0];
    return { key: pic.key, name: pic.name, bg: pic.bg, src, fit: 'contain', pos: 'center', pad: true };
  }

  // ---------------- Spillflyt ----------------

  start(): void {
    this.questions.set(getPlayableQuestions());
    this.teams.update((teams) => teams.map((team) => ({ ...team, score: 0 })));
    this.index.set(0);
    this.correctIds.set([]);
    this.turnCounter.set(0);
    this.leaderRound.set(null);
    this.loadQuestion();
    this.preloadMedia();
  }

  submitText(raw: string): TextResult {
    const question = this.question();

    if (this.phase() !== 'answer' || !question) {
      return 'ignored';
    }

    const answer = raw.trim();

    if (answer === '') {
      return 'empty';
    }

    this.lastAnswer.set(answer);

    const result = this.answerService.check(answer, question);

    if (result !== 'wrong') {
      this.almost.set(result === 'almost');
      this.award();
      return result;
    }

    this.markWrong();
    return 'wrong';
  }

  pickOption(optionIndex: number): void {
    const question = this.question();

    if (this.phase() !== 'answer' || !question || this.wrongOptions().includes(optionIndex)) {
      return;
    }

    const penalty = question.penalty?.[optionIndex];
    const teamId = this.activeTeamId();

    if (penalty && teamId !== null) {
      this.addPoints(teamId, penalty);
      this.lastPenalty.set({ teamId, points: penalty, drink: question.drinkMessage?.[optionIndex] });
    } else {
      this.lastPenalty.set(null);
    }

    this.lastAnswer.set(question.options?.[optionIndex] ?? '');

    if (optionIndex === question.correct) {
      this.award();
      return;
    }

    this.wrongOptions.update((wrong) => [...wrong, optionIndex]);
    this.markWrong();
  }

  steal(teamId: number): void {
    if (this.phase() !== 'steal' || !this.stealers().some((team) => team.id === teamId)) {
      return;
    }

    this.activeTeamId.set(teamId);
    this.stealing.set(true);
    this.phase.set('answer');
  }

  nobody(): void {
    if (this.phase() !== 'steal') {
      return;
    }

    this.finishWithoutWinner();
  }

  /** prank: gå til neste trinn (vanlig spørsmål → PRANK! → det egentlige spørsmålet). */
  /** prank trinn 0: sjekk «oppgaven». Klarer de den, får de poeng; ellers blir det PRANK!. */
  submitPrankSetup(raw: string): 'empty' | 'won' | 'prank' {
    const question = this.question();
    if (!question?.prank || this.prankStep() !== 0) {
      return 'prank';
    }
    if (!raw.trim()) {
      return 'empty';
    }
    const groups = question.prank.setupAcceptAll ?? [];
    const won = groups.length > 0 && this.answerService.check(raw, { ...question, accept: [], acceptGroups: [], acceptAll: groups }) !== 'wrong';
    const teamId = this.activeTeamId();
    if (won && teamId !== null) {
      this.addPoints(teamId, 1);
    }
    this.prankWon.set(won);
    if (won) {
      this.sound.playCorrect();
    }
    this.prankStep.set(1);
    return won ? 'won' : 'prank';
  }

  /** Speedrunde: lukk introen og start klokka. */
  startSpeedRound(): void {
    if (!this.speedIntro()) {
      return;
    }
    this.speedIntro.set(false);
    this.startTimer();
  }

  /** Speedrunde: tiden er ute – ingen poeng, fasiten vises. */
  timeUp(): void {
    if (this.phase() !== 'answer' && this.phase() !== 'steal') {
      return;
    }
    this.timedOut.set(true);
    this.stopTimer();
    this.sound.playFail();
    this.finishWithoutWinner();
  }

  /** Sekunder på klokka for dette spørsmålet: `tid` på spørsmålet → speedrunde → standard. 0 = ingen klokke. */
  readonly timerSeconds = computed(() => {
    const question = this.question();
    return question?.tid ?? this.round()?.timerSeconds ?? DEFAULT_QUESTION_SECONDS;
  });

  /** Pause klokka, eller fortsett der den slapp. Lagene kan svare også under pause. */
  togglePause(): void {
    const paused = this.pausedMs();
    if (paused !== null) {
      this.pausedMs.set(null);
      this.deadline.set(Date.now() + paused);
      return;
    }
    const deadline = this.deadline();
    if (deadline !== null) {
      this.deadline.set(null);
      this.pausedMs.set(Math.max(0, deadline - Date.now()));
    }
  }

  private stopTimer(): void {
    this.deadline.set(null);
    this.pausedMs.set(null);
  }

  private startTimer(): void {
    this.pausedMs.set(null);
    const seconds = this.timerSeconds();
    this.deadline.set(seconds > 0 ? Date.now() + seconds * 1000 : null);
  }

  advancePrank(): void {
    this.prankStep.update((step) => Math.min(step + 1, 2));
    // Det egentlige prank-spørsmålet får klokka først når det vises.
    if (this.prankStep() === 2 && this.phase() === 'answer' && this.deadline() === null) {
      this.startTimer();
    }
  }

  /** «RUNDE 2» osv. etter plasseringen i quizen (ikke tallet i datafila). */
  roundLabelFor(roundNumber: number | null | undefined): string {
    const round = this.rounds().find((r) => r.number === roundNumber);
    if (!round) {
      return '';
    }
    if (round.bonus) {
      return 'BONUSRUNDE';
    }
    const position = this.rounds().filter((r) => !r.bonus).findIndex((r) => r.number === roundNumber) + 1;
    return `RUNDE ${position}`;
  }

  nextStep(): void {
    const steps = this.question()?.media?.steps ?? [];
    this.step.update((step) => Math.min(step + 1, steps.length - 1));
  }

  /** Neste spørsmål – eller «Hvem leder» hvis runden er ferdig. Brukes også av «Hopp over». */
  next(): void {
    if (this.phase() === 'leader' || this.phase() === 'final' || !this.question()) {
      return;
    }

    this.turnCounter.update((counter) => counter + 1);

    if (this.isLastInRound()) {
      this.leaderRound.set(this.question()!.round);
      this.phase.set('leader');
      return;
    }

    this.index.set(this.nextIndex());
    this.loadQuestion();
  }

  skip(): void {
    this.next();
  }

  /** Fra «Hvem leder»: neste runde, eller sluttresultat. */
  continueFromLeader(): void {
    if (this.phase() !== 'leader') {
      return;
    }

    if (this.isLastQuestion()) {
      this.phase.set('final');
      return;
    }

    this.index.set(this.nextIndex());
    this.loadQuestion();
  }

  // ---------------- Hjelpere ----------------

  private loadQuestion(): void {
    this.phase.set('answer');
    this.prankStep.set(this.question()?.type === 'prank' ? 0 : 2);
    this.prankWon.set(false);

    // Speedrunde: intro før første spørsmål i runden, ellers starter klokka med en gang.
    this.timedOut.set(false);
    this.stopTimer();
    const current = this.question();
    const isSpeed = !!this.round()?.timerSeconds;
    const firstInRound = !!current && this.questions().findIndex((q) => q.round === current.round) === this.index();
    this.speedIntro.set(isSpeed && firstInRound);
    // Klokka starter med en gang – unntatt bak speedrunde-introen og på prank-«oppgaven».
    if (!this.speedIntro() && current?.type !== 'prank') {
      this.startTimer();
    }
    this.optionOrder.set(shuffle((this.question()?.options ?? []).map((_, i) => i)));
    this.activeTeamId.set(this.turnTeam()?.id ?? null);
    this.stealing.set(false);
    this.tried.set([]);
    this.wrongOptions.set([]);
    this.winnerId.set(null);
    this.lastAnswer.set('');
    this.lastPenalty.set(null);
    this.almost.set(false);
    this.revealed.set(false);
    this.step.set(0);
  }

  private award(): void {
    const teamId = this.activeTeamId();
    this.sound.playCorrect();

    if (teamId !== null) {
      this.addPoints(teamId, 1);
    }

    this.winnerId.set(teamId);
    this.stopTimer();
    const questionId = this.question()?.id;
    if (questionId) {
      this.correctIds.update((ids) => [...ids, questionId]);
    }
    this.showSolution();
    this.phase.set('done');
  }

  private markWrong(): void {
    const teamId = this.activeTeamId();
    this.sound.playFail();

    if (teamId !== null) {
      this.tried.update((tried) => [...tried, teamId]);
    }

    // Et spørsmål kan bare stjeles én gang.
    if (this.stealing() || this.stealers().length === 0) {
      this.finishWithoutWinner();
      return;
    }

    this.phase.set('steal');
  }

  private finishWithoutWinner(): void {
    this.stopTimer();
    this.winnerId.set(null);
    this.showSolution();
    this.phase.set('done');
  }

  private showSolution(): void {
    this.revealed.set(true);
    const steps = this.question()?.media?.steps ?? [];
    if (steps.length) {
      this.step.set(steps.length - 1);
    }
  }

  private addPoints(teamId: number, points: number): void {
    this.teams.update((teams) =>
      teams.map((team) => (team.id === teamId ? { ...team, score: team.score + points } : team)),
    );
  }

  private findTeam(id: number | null): QuizTeam | undefined {
    return id === null ? undefined : this.teams().find((team) => team.id === id);
  }

  // ---------------- Lagring (overlever omlasting av siden) ----------------

  private save(): void {
    const state: SavedState = {
      teams: this.teams(),
      nextTeamId: this.nextTeamId,
      questionId: this.question()?.id ?? null,
      index: this.index(),
      turnCounter: this.turnCounter(),
      phase: this.phase(),
      activeTeamId: this.activeTeamId(),
      stealing: this.stealing(),
      tried: this.tried(),
      wrongOptions: this.wrongOptions(),
      optionOrder: this.optionOrder(),
      winnerId: this.winnerId(),
      lastAnswer: this.lastAnswer(),
      lastPenalty: this.lastPenalty(),
      almost: this.almost(),
      revealed: this.revealed(),
      step: this.step(),
      prankStep: this.prankStep(),
      prankWon: this.prankWon(),
      deadline: this.deadline(),
      pausedMs: this.pausedMs(),
      speedIntro: this.speedIntro(),
      timedOut: this.timedOut(),
      leaderRound: this.leaderRound(),
      correctIds: this.correctIds(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Lagring er bare en bonus – quizen virker uten.
    }
  }

  /** Lagrede lag uten et av lagbildene i TEAM_IMAGES (f.eks. en vanlig emoji) får et nytt. */
  private withCurrentPictures(teams: QuizTeam[]): QuizTeam[] {
    return teams.reduce<QuizTeam[]>((done, team, i) => {
      const ok = TEAM_IMAGES.includes(team.pic.src ?? '');
      const pic = ok ? team.pic : this.drawPicture(team.pic, [...done, ...teams.slice(i + 1)]);
      return [...done, { ...team, pic }];
    }, []);
  }

  /** Lagrede lag med en farge som ikke finnes i TEAM_COLORS lenger, får en ledig farge. */
  private withCurrentColors(teams: QuizTeam[]): QuizTeam[] {
    const all = TEAM_COLORS.map((color) => color.bg);
    const free = all.filter((bg) => !teams.some((team) => team.pic.bg === bg));
    return teams.map((team) =>
      all.includes(team.pic.bg) ? team : { ...team, pic: { ...team.pic, bg: free.shift() ?? all[0] } },
    );
  }

  private restore(): void {
    let state: SavedState;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      state = JSON.parse(raw) as SavedState;
    } catch {
      return;
    }

    this.teams.set(this.withCurrentPictures(this.withCurrentColors(state.teams ?? [])));
    this.nextTeamId = state.nextTeamId ?? this.nextTeamId;

    // Finn spørsmålet på id, så det treffer selv om spørsmålsfila er endret siden.
    const questions = this.questions();
    const byId = questions.findIndex((question) => question.id === state.questionId);
    const sameQuestion = byId !== -1;
    this.index.set(sameQuestion ? byId : Math.min(state.index ?? 0, Math.max(questions.length - 1, 0)));

    this.turnCounter.set(state.turnCounter ?? 0);
    this.correctIds.set(state.correctIds ?? []);
    this.leaderRound.set(state.leaderRound ?? null);

    if (!sameQuestion) {
      // Spørsmålet finnes ikke lenger: start dette spørsmålet på nytt.
      this.loadQuestion();
      return;
    }

    this.phase.set(state.phase ?? 'answer');
    this.activeTeamId.set(state.activeTeamId ?? this.turnTeam()?.id ?? null);
    this.stealing.set(!!state.stealing);
    this.tried.set(state.tried ?? []);
    this.wrongOptions.set(state.wrongOptions ?? []);
    const optionCount = this.question()?.options?.length ?? 0;
    const savedOrder = state.optionOrder ?? [];
    this.optionOrder.set(
      savedOrder.length === optionCount ? savedOrder : shuffle(Array.from({ length: optionCount }, (_, i) => i)),
    );
    this.winnerId.set(state.winnerId ?? null);
    this.lastAnswer.set(state.lastAnswer ?? '');
    this.lastPenalty.set(state.lastPenalty ?? null);
    this.almost.set(!!state.almost);
    this.revealed.set(!!state.revealed);
    this.step.set(state.step ?? 0);
    this.prankStep.set(this.question()?.type === 'prank' ? (state.prankStep ?? 0) : 2);
    this.prankWon.set(!!state.prankWon);
    this.deadline.set(state.deadline ?? null);
    this.pausedMs.set(state.pausedMs ?? null);
    // Gikk klokka ut mens siden var lukket: avslutt spørsmålet stille (ingen lyd ved omlasting).
    const deadline = this.deadline();
    if (deadline !== null && Date.now() >= deadline && (this.phase() === 'answer' || this.phase() === 'steal')) {
      this.timedOut.set(true);
      this.finishWithoutWinner();
      return;
    }
    this.speedIntro.set(!!state.speedIntro);
    this.timedOut.set(!!state.timedOut);
  }
}

const STORAGE_KEY = 'nina-lore-quiz-state-v1';

/** Fisher–Yates: tilfeldig rekkefølge. */
function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

interface SavedState {
  teams: QuizTeam[];
  nextTeamId: number;
  questionId: string | null;
  index: number;
  turnCounter: number;
  phase: Phase;
  activeTeamId: number | null;
  stealing: boolean;
  tried: number[];
  wrongOptions: number[];
  optionOrder?: number[];
  winnerId: number | null;
  lastAnswer: string;
  lastPenalty: { teamId: number; points: number; drink?: string } | null;
  almost: boolean;
  revealed: boolean;
  step: number;
  prankStep?: number;
  prankWon?: boolean;
  deadline?: number | null;
  pausedMs?: number | null;
  speedIntro?: boolean;
  timedOut?: boolean;
  leaderRound: number | null;
  correctIds: string[];
}

export function findRound(roundNumber: number): QuizRound | undefined {
  return ROUNDS.find((round) => round.number === roundNumber);
}


/** Fasiten som vises for et spørsmål. */
export function answerTextFor(question: QuizQuestion): string {
  if (question.answerText) {
    return question.answerText;
  }
  if (question.type === 'choice' && question.correct !== undefined) {
    return question.options?.[question.correct] ?? '';
  }
  return question.accept?.[0] ?? question.acceptGroups?.[0]?.[0] ?? '';
}
