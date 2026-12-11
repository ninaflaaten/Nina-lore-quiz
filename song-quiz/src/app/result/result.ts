import { Component, HostListener, OnDestroy, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { teamMainColor } from '../data/quiz-data';
import { QuizTeam } from '../models/quiz';
import { SoundService } from '../components/sound';
import { AudioService } from '../services/audio';
import { StarComponent } from '../components/star/star';
import { TeamPicComponent } from '../components/team-pic/team-pic';

interface Placed {
  team: QuizTeam;
  place: number;
}

/** Ett trinn på pallen. Lag med like mange poeng deler trinn. */
interface Step {
  place: number;
  score: number;
  teams: QuizTeam[];
}

type Stage = 'reveal' | 'drumroll' | 'winner';

const DRUMROLL_MS = 3400;
/** Teksten og lagkortene toner ut rett før pallen kommer. */
const FADE_OUT_MS = 500;
const CONFETTI_COLORS = ['#ff3d9a', '#ffb8d9', '#8ff3ff', '#ff9a2e', '#2ee87a', '#ffffff'];

/**
 * Sluttresultat som seremoni:
 * 1. «Hvem vant?» – hvert klikk/tastetrykk avslører én plassering, fra sist og oppover.
 * 2. Trommevirvel – «Og vinneren er …».
 * 3. Pallen: vinneren øverst i lagfargen, 1.–3. plass på trinnene, resten nederst.
 */
@Component({
  selector: 'app-result',
  imports: [StarComponent, TeamPicComponent],
  templateUrl: './result.html',
  styleUrl: './result.scss',
})
export class ResultComponent implements OnDestroy {
  private readonly router = inject(Router);
  private readonly sound = inject(SoundService);
  private readonly audio = inject(AudioService);
  private drumrollTimer?: ReturnType<typeof setTimeout>;
  private fadeTimer?: ReturnType<typeof setTimeout>;

  /** Lagene sortert fra flest til færrest poeng. */
  readonly ranking = input.required<QuizTeam[]>();

  readonly stage = signal<Stage>('reveal');
  /** Sant mens avsløringen toner ut. */
  readonly leaving = signal(false);
  /** Hvor mange av de andre lagene som er avslørt (fra sisteplass og oppover). */
  readonly revealed = signal(0);

  /** Plassering med delte plasser ved likt poeng (1, 1, 3 …). */
  readonly placed = computed<Placed[]>(() =>
    this.ranking().map((team, _, all) => ({
      team,
      place: all.findIndex((other) => other.score === team.score) + 1,
    })),
  );

  readonly winners = computed(() => this.placed().filter((entry) => entry.place === 1));

  /** Alle andre enn vinnerne, i den rekkefølgen de avsløres (sist først). */
  readonly others = computed(() => this.placed().filter((entry) => entry.place !== 1).reverse());

  /** De avslørte billettene, vist i plassrekkefølge (2. plass til venstre). */
  readonly tickets = computed(() =>
    this.others()
      .slice(0, this.revealed())
      .sort((a, b) => a.place - b.place),
  );

  readonly nextLabel = computed(() => {
    const next = this.others()[this.revealed()];
    return next ? `${next.place}. plass` : 'vinneren';
  });

  /** Trinnene som er i bruk, i visningsrekkefølge: 2. plass, 1. plass, 3. plass. */
  readonly podium = computed<Step[]>(() =>
    [2, 1, 3]
      .map((place) => this.placed().filter((entry) => entry.place === place))
      .filter((entries) => entries.length > 0)
      .map((entries) => ({
        place: entries[0].place,
        score: entries[0].team.score,
        teams: entries.map((entry) => entry.team),
      })),
  );

  /** Lagene som ikke kom på pallen. */
  readonly rest = computed(() => this.placed().filter((entry) => entry.place > 3));

  /** «8 poeng · vant med 1 poeng over The Barbies» */
  readonly summary = computed(() => {
    const winners = this.winners();
    const score = winners[0]?.team.score ?? 0;
    if (winners.length > 1) {
      return `${score} poeng · delt seier`;
    }
    const next = this.placed().filter((entry) => entry.place === 2);
    if (!next.length) {
      return `${score} poeng`;
    }
    const names = next.length > 2 ? `${next.length} lag` : next.map((entry) => entry.team.name).join(' og ');
    return `${score} poeng · vant med ${score - next[0].team.score} poeng over ${names}`;
  });

  /** Størst mulig navn som får plass på én linje. Veldig lange (delt seier) brytes i stedet. */
  readonly nameSize = computed(() => {
    const length = this.winners().map((entry) => entry.team.name).join(' & ').length;
    return Math.max(60, Math.min(150, Math.floor(1700 / (0.8 * length))));
  });

  /** Hovedfargen til laget. */
  teamColor(team: QuizTeam): string {
    return teamMainColor(team.pic.bg);
  }

  /** Konfettibiter med tilfeldig plass, farge og fart (lages én gang). */
  readonly confetti = Array.from({ length: 80 }, () => ({
    left: Math.random() * 100,
    delay: Math.random() * 4,
    duration: 3 + Math.random() * 3,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    size: 10 + Math.random() * 14,
    round: Math.random() < 0.35,
  }));

  /** Klikk hvor som helst eller trykk en tast for å avsløre neste. */
  advance(): void {
    if (this.stage() !== 'reveal') {
      return;
    }
    if (this.revealed() < this.others().length) {
      this.sound.playButton();
      this.revealed.update((n) => n + 1);
      return;
    }
    this.stage.set('drumroll');
    this.audio.playDrumroll();
    this.fadeTimer = setTimeout(() => this.leaving.set(true), DRUMROLL_MS - FADE_OUT_MS);
    this.drumrollTimer = setTimeout(() => {
      this.audio.stopDrumroll();
      this.stage.set('winner');
    }, DRUMROLL_MS);
  }

  @HostListener('document:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    if (event.repeat || ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(event.key)) {
      return;
    }
    if (this.stage() === 'reveal') {
      event.preventDefault();
      this.advance();
    }
  }

  playAgain(event: Event): void {
    event.stopPropagation();
    this.sound.playButton();
    this.router.navigate(['/lobby']);
  }

  goHome(event: Event): void {
    event.stopPropagation();
    this.sound.playButton();
    this.router.navigate(['/']);
  }

  ngOnDestroy(): void {
    clearTimeout(this.drumrollTimer);
    clearTimeout(this.fadeTimer);
    this.audio.stopDrumroll();
  }
}
