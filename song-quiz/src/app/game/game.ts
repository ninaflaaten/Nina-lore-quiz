import {
  Component,
  ElementRef,
  afterRenderEffect,
  HostListener,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { GameService, answerTextFor } from '../services/game';
import { AnswerService } from '../services/answer';
import { DRINKING_MODE } from '../data/quiz-data';
import { SoundService } from '../components/sound';
import { MediaComponent } from '../components/media/media';
import { TeamPicComponent } from '../components/team-pic/team-pic';
import { LeaderComponent } from '../leader/leader';
import { ResultComponent } from '../result/result';

/** Spørsmålsteksten: vanlig størrelse, og hvor langt ned den kan krympe for lange spørsmål. */
const PROMPT_MAX_PX = 56;
const PROMPT_MIN_PX = 30;

@Component({
  selector: 'app-game',
  imports: [MediaComponent, TeamPicComponent, LeaderComponent, ResultComponent],
  templateUrl: './game.html',
  styleUrl: './game.scss',
})
export class Game implements OnDestroy {
  readonly game = inject(GameService);
  private readonly sound = inject(SoundService);
  private readonly router = inject(Router);

  private readonly answerInput = viewChild<ElementRef<HTMLInputElement>>('answerInput');
  private readonly promptEl = viewChild<ElementRef<HTMLElement>>('promptEl');
  private readonly qbodyEl = viewChild<ElementRef<HTMLElement>>('qbodyEl');

  readonly draft = signal('');

  /** Speedrunde: nåtid som oppdateres 4 ganger i sekundet, for nedtellingen. */
  private readonly now = signal(Date.now());
  private readonly clock = setInterval(() => this.now.set(Date.now()), 250);

  readonly isSpeedRound = computed(() => !!this.game.round()?.timerSeconds);
  /** Sekunder på klokka for dette spørsmålet (`tid` → speedrunde → standard 30). */
  readonly totalSeconds = computed(() => this.game.timerSeconds());

  readonly paused = computed(() => this.game.pausedMs() !== null);

  /** Millisekunder igjen (null = ingen klokke). Står stille under pause. */
  private readonly msLeft = computed(() => {
    const paused = this.game.pausedMs();
    if (paused !== null) {
      return paused;
    }
    const deadline = this.game.deadline();
    if (deadline !== null) {
      return Math.max(0, deadline - this.now());
    }
    return this.game.speedIntro() ? this.totalSeconds() * 1000 : null;
  });

  /** Sekunder igjen (null = ingen klokke). */
  readonly secondsLeft = computed(() => {
    const ms = this.msLeft();
    return ms === null ? null : Math.ceil(ms / 1000);
  });

  /** Andel tid igjen (0–1), til stolpen. */
  readonly timeFraction = computed(() => {
    const total = this.totalSeconds() * 1000;
    return total ? Math.min(1, (this.msLeft() ?? 0) / total) : 0;
  });

  readonly emptyError = signal(false);

  readonly q = this.game.question;

  private readonly answers = inject(AnswerService);

  readonly roundPill = computed(() => {
    const round = this.game.round();
    if (!round) {
      return '';
    }
    const label = this.game.roundLabelFor(round.number);
    return `${label.charAt(0)}${label.slice(1).toLowerCase()} · ${round.title}`;
  });

  /** Liten etikett over spørsmålet. Bare der spørsmålet ikke sier det selv. */
  readonly badgeText = computed(() => (this.q()?.type === 'lyric' ? 'Fyll inn ordet' : ''));

  /** lyric: hver linje delt opp rundt ____ (det manglende ordet). */
  readonly lyricLines = computed(() => (this.q()?.lines ?? []).map((line) => line.split('____')));

  /** any_of: hvilken gruppe svaret traff. */
  private readonly matchedGroup = computed(() => {
    const groups = this.q()?.acceptGroups ?? [];
    return this.game.winnerId() !== null ? this.answers.matchGroup(this.game.lastAnswer(), groups) : -1;
  });

  /** any_of: 5 andre titler (ikke den laget sa). showFirst kommer først, så tilfeldige. */
  readonly otherAnswers = computed(() => {
    const question = this.q();
    const groups = question?.acceptGroups ?? [];
    const matched = this.matchedGroup();
    const titles = groups.filter((_, i) => i !== matched).map((group) => group[0]);
    const first = (question?.showFirst ?? []).filter((title) => titles.includes(title));
    const rest = titles.filter((title) => !first.includes(title));
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    return [...first, ...rest].slice(0, 5);
  });

  readonly isChoice = computed(() => this.q()?.type === 'choice');
  readonly hasMedia = computed(() => {
    const question = this.q();
    if (!question) {
      return false;
    }
    const media = question.media;
    if (question.type === 'text' && question.lines?.length && !this.game.revealed()) {
      return true;
    }
    if (question.type === 'emoji' || question.type === 'gibberish') {
      return true;
    }
    if (!media) {
      return false;
    }
    // Bare fasitbilde (ingen bilde før svaret): vis det først når fasiten vises.
    const onlyReveal = media.kind === 'image' && !media.src && !media.steps?.length && !!media.revealSrc;
    return onlyReveal ? this.game.revealed() : true;
  });

  readonly subtitle = computed(() => {
    const question = this.q();
    if (!question) {
      return '';
    }
    if (question.subtitle) {
      return question.subtitle;
    }
    if (question.type !== 'emoji') {
      return '';
    }
    const n = question.words;
    return n ? `Tittelen har ${n} ord. Det holder med tittelen.` : 'Det holder med tittelen.';
  });

  /** Prank trinn 0 ser ut som et vanlig spørsmål, men viser «oppgaven» (f.eks. de 7 fjellene). */
  readonly displayPrompt = computed(() => {
    const question = this.q();
    if (question?.type === 'prank' && this.game.prankStep() < 2 && question.prank) {
      return question.prank.setup;
    }
    return question?.prompt ?? '';
  });

  readonly fasit = computed(() => {
    const question = this.q();
    const groups = question?.acceptGroups ?? [];
    const matched = this.matchedGroup();
    const text = matched !== -1 ? groups[matched][0] : question ? answerTextFor(question) : '';
    const [main, ...rest] = text.split(' – ');
    // Så stort som mulig på én linje ved siden av knappen. De lengste brytes over to linjer.
    const width = this.nextLabel() === 'Neste' ? 940 : 820;
    const size = Math.max(60, Math.min(question?.type === 'any_of' ? 76 : 112, Math.floor(width / (0.77 * main.length))));
    return { main, sub: rest.join(' – '), size };
  });

  readonly options = computed(() => {
    const question = this.q();
    if (!question?.options) {
      return [];
    }
    const phase = this.game.phase();
    const done = phase === 'done';
    const wrong = this.game.wrongOptions();

    const options = question.options;
    const order = this.game.optionOrder().length === options.length ? this.game.optionOrder() : options.map((_, i) => i);

    // position = plassen på skjermen (1–4), i = indeksen i datafila.
    return order.map((i, position) => {
      const text = options[i];
      const isWrong = wrong.includes(i);
      const isRight = done && i === question.correct;
      return {
        index: i,
        number: position + 1,
        text,
        right: isRight,
        wrong: isWrong,
        // Når spørsmålet er avgjort: alt annet enn riktig og valgt-feil dempes.
        dim: done && !isRight && !isWrong,
        badge: isRight ? 'Riktig!' : isWrong ? 'Feil' : '',
        disabled: phase !== 'answer' || isWrong,
      };
    });
  });

  readonly penaltyText = computed(() => {
    const penalty = this.game.lastPenalty();
    const team = penalty && this.game.teams().find((t) => t.id === penalty.teamId);
    if (!penalty || !team) {
      return '';
    }
    if (DRINKING_MODE && penalty.drink) {
      return penalty.drink;
    }
    const points = penalty.points < 0 ? `−${Math.abs(penalty.points)}` : `+${penalty.points}`;
    return `${points} poeng til ${team.name}`;
  });

  /** Spørsmål uten bilde: stor emoji på nøytral bakgrunn. */
  readonly icon = computed(() => this.q()?.icon ?? this.game.round()?.icon ?? '✨');

  /** «+1»/«−1» som spretter ved raden når et lag får eller mister poeng. */
  readonly gains = signal<Record<number, number>>({});
  /** Lag som nettopp fikk endret poengsum (tallet spretter i poengtavla). */
  readonly bumped = signal<number[]>([]);
  private lastScores = new Map<number, number>();

  /** Nedtelling: hvit, og rød de siste 5 sekundene. */
  readonly timerColor = computed(() => ((this.secondsLeft() ?? 99) > 5 ? '#ffffff' : '#ff5c6c'));

  /** Linja under vinnerlaget i poengtavla: «+1», og ny plassering hvis laget klatret. */
  readonly winnerNote = computed(() => {
    const winner = this.game.winner();
    if (!winner) {
      return '';
    }
    const place = (score: number) =>
      this.game.teams().filter((team) => team.id !== winner.id && team.score > score).length + 1;
    const now = place(winner.score);
    return now < place(winner.score - 1) ? `+1 · ↑ ${now}. plass` : '+1';
  });

  readonly nextLabel = computed(() => (this.game.isLastInRound() ? 'Hvem leder?' : 'Neste'));

  constructor() {
    if (this.game.teams().length === 0) {
      this.router.navigate(['/lobby']);
    }

    // Ny tur (nytt spørsmål eller stjeling): tøm feltet og sett fokus i det.
    effect(() => {
      const phase = this.game.phase();
      this.game.activeTeamId();
      this.game.index();
      this.game.prankStep();

      untracked(() => {
        if (phase === 'answer') {
          this.draft.set('');
          this.emptyError.set(false);
          setTimeout(() => this.answerInput()?.nativeElement.focus());
        }
      });
    });

    // Spørsmålsteksten tilpasses plassen når innholdet i kortet endrer seg …
    afterRenderEffect(() => {
      this.displayPrompt();
      this.subtitle();
      this.game.phase();
      this.game.index();
      this.fitPrompt();
    });

    // … når plassen endrer seg (nedtelling eller knapper dukker opp under) …
    effect((onCleanup) => {
      const body = this.qbodyEl()?.nativeElement;
      if (!body || typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(() => this.fitPrompt());
      observer.observe(body);
      onCleanup(() => observer.disconnect());
    });

    // … og når fonten er lastet, siden den er bredere enn reservefonten.
    document.fonts?.addEventListener('loadingdone', this.fitPrompt);

    // Poengtavle: la tallet sprette når et lag får eller mister poeng.
    effect(() => {
      const teams = this.game.teams();
      untracked(() => {
        const changed = teams.filter(
          (team) => this.lastScores.has(team.id) && this.lastScores.get(team.id) !== team.score,
        );
        const deltas: Record<number, number> = {};
        changed.forEach((team) => (deltas[team.id] = team.score - (this.lastScores.get(team.id) ?? 0)));
        this.lastScores = new Map(teams.map((team) => [team.id, team.score]));
        if (changed.length) {
          this.bumped.set(changed.map((team) => team.id));
          this.gains.set(deltas);
          setTimeout(() => this.bumped.set([]), 750);
          setTimeout(() => this.gains.set({}), 1600);
        }
      });
    });

    // Speedrunde: når klokka når 0, er sangen over.
    effect(() => {
      const deadline = this.game.deadline();
      if (deadline !== null && this.now() >= deadline) {
        untracked(() => this.game.timeUp());
      }
    });
  }

  /** Krymper spørsmålsteksten til den får plass i midtsonen av kortet. */
  private readonly fitPrompt = (): void => {
    const prompt = this.promptEl()?.nativeElement;
    const body = this.qbodyEl()?.nativeElement;
    if (!prompt || !body) {
      return;
    }
    let size = PROMPT_MAX_PX;
    prompt.style.fontSize = `${size}px`;
    while (
      size > PROMPT_MIN_PX &&
      (body.scrollHeight > body.clientHeight + 1 || prompt.scrollWidth > prompt.clientWidth + 1)
    ) {
      size -= 2;
      prompt.style.fontSize = `${size}px`;
    }
  };

  onDraft(value: string): void {
    this.draft.set(value);
    this.emptyError.set(false);
  }

  onInputKey(event: KeyboardEvent): void {
    if (event.repeat) {
      return; // holdt-inne Enter skal ikke hoppe over PRANK! eller svare to ganger
    }
    if (this.game.speedIntro()) {
      return; // håndteres av onKey (starter klokka)
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      this.check();
    }
  }

  check(): void {
    // Prank: «Nevn de 7 fjellene». Alle 7 = poeng, ellers PRANK! oppå skjermen.
    if (this.q()?.type === 'prank' && this.game.prankStep() < 2) {
      if (this.game.prankStep() === 1) {
        this.game.advancePrank();
        return;
      }
      if (this.game.submitPrankSetup(this.draft()) === 'empty') {
        this.emptyError.set(true);
      }
      return;
    }
    const result = this.game.submitText(this.draft());
    if (result === 'empty') {
      this.emptyError.set(true);
      this.answerInput()?.nativeElement.focus();
    }
  }

  pick(index: number): void {
    this.game.pickOption(index);
  }

  steal(teamId: number): void {
    this.sound.playButton();
    this.game.steal(teamId);
  }

  next(): void {
    this.sound.playButton();
    this.game.next();
  }

  skip(): void {
    this.game.skip();
  }

  /** Enter går videre når spørsmålet er ferdig. */
  @HostListener('document:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    // Speedrunde-intro: hvilken som helst tast starter klokka.
    if (this.game.speedIntro() && this.game.phase() === 'answer') {
      if (!event.repeat && !['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) {
        event.preventDefault();
        event.stopPropagation();
        this.game.startSpeedRound();
      }
      return;
    }
    // Prank-skjermen: hvilken som helst tast går videre til det egentlige spørsmålet.
    if (this.q()?.type === 'prank' && this.game.prankStep() === 1 && this.game.phase() === 'answer') {
      if (!event.repeat && !['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) {
        event.preventDefault();
        this.game.advancePrank();
      }
      return;
    }
    // Flervalg: tastene 1–4 velger svar.
    const target = event.target as HTMLElement | null;
    if (/^[1-4]$/.test(event.key) && !event.repeat && this.isChoice() && this.game.phase() === 'answer') {
      if (target?.tagName !== 'INPUT') {
        const option = this.options()[Number(event.key) - 1];
        if (option && !option.disabled) {
          event.preventDefault();
          this.pick(option.index);
        }
      }
      return;
    }
    if (event.key !== 'Enter' || event.repeat) {
      return;
    }
    if (target && ['BUTTON', 'INPUT', 'A'].includes(target.tagName)) {
      return;
    }
    if (this.game.phase() === 'done') {
      this.next();
    } else if (this.game.phase() === 'leader') {
      this.game.continueFromLeader();
    }
  }

  ngOnDestroy(): void {
    clearInterval(this.clock);
    document.fonts?.removeEventListener('loadingdone', this.fitPrompt);
  }
}
