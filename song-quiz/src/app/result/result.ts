import { Component, HostListener, OnDestroy, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { QuizTeam } from '../models/quiz';
import { SoundService } from '../components/sound';
import { AudioService } from '../services/audio';
import { StarComponent } from '../components/star/star';
import { TeamPicComponent } from '../components/team-pic/team-pic';

interface Placed {
  team: QuizTeam;
  place: number;
}

type Stage = 'reveal' | 'drumroll' | 'winner';

const DRUMROLL_MS = 3400;
const CONFETTI_COLORS = ['#ff3d9a', '#ffb8d9', '#8ff3ff', '#ff9a2e', '#2ee87a', '#ffffff'];

/**
 * Sluttresultat som seremoni:
 * 1. «Hvem vant?» – hvert klikk/tastetrykk avslører én plassering, fra sist og oppover.
 * 2. Trommevirvel – «Og vinneren er …».
 * 3. Vinneren med krone, konfetti og stor 3D-tekst.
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

  /** Lagene sortert fra flest til færrest poeng. */
  readonly ranking = input.required<QuizTeam[]>();

  readonly stage = signal<Stage>('reveal');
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

  readonly winnerNames = computed(() => this.winners().map((w) => w.team.name).join(' & '));
  readonly winnerScore = computed(() => this.winners()[0]?.team.score ?? 0);
  readonly nameSize = computed(() => {
    const length = this.winnerNames().length;
    return length <= 10 ? 150 : length <= 16 ? 120 : length <= 26 ? 92 : 70;
  });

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
    this.audio.stopDrumroll();
  }
}
