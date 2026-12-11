import { Component, HostListener, computed, inject, input, output } from '@angular/core';
import { QuizTeam } from '../models/quiz';
import { TeamPicComponent } from '../components/team-pic/team-pic';
import { GameService, findRound } from '../services/game';
import { DRINKING_MODE, SIPS_FOR_LEADER } from '../data/quiz-data';

/** «Hvem leder» etter hver runde: bare lederen, stort. Ingen pall, ingen liste, ingen animasjon. */
@Component({
  selector: 'app-leader',
  imports: [TeamPicComponent],
  templateUrl: './leader.html',
  styleUrl: './leader.scss',
})
export class LeaderComponent {
  private readonly game = inject(GameService);

  readonly leaders = input.required<QuizTeam[]>();
  readonly round = input<number | null>(null);
  readonly isLast = input(false);
  readonly continue = output<void>();

  readonly title = computed(() => {
    const round = findRound(this.round() ?? 0);
    if (!round) {
      return 'Stillingen';
    }
    return round.bonus ? 'Etter bonusrunden' : `Etter ${this.game.roundLabelFor(round.number).toLowerCase()}`;
  });

  /** «A», «A og B» eller «A, B og C». */
  readonly names = computed(() => {
    const names = this.leaders().map((team) => team.name);
    return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} og ${names[names.length - 1]}`;
  });

  readonly score = computed(() => this.leaders()[0]?.score ?? 0);
  readonly tie = computed(() => this.leaders().length > 1);

  /** «Deler ut 3 slurker» (ved delt ledelse: «… hver») – bare når DRINKING_MODE er på. */
  readonly sips = computed(() => {
    if (!DRINKING_MODE || !this.leaders().length) {
      return '';
    }
    // Veksler mellom tallene i SIPS_FOR_LEADER, én per «Hvem leder»-skjerm.
    const roundIndex = Math.max(0, this.game.rounds().findIndex((round) => round.number === this.round()));
    const count = SIPS_FOR_LEADER[roundIndex % SIPS_FOR_LEADER.length];
    return `Deler ut ${count} ${count === 1 ? 'slurk' : 'slurker'}${this.tie() ? ' hver' : ''}`;
  });

  readonly nameSize = computed(() => {
    const length = this.names().length;
    return length <= 14 ? 132 : length <= 28 ? 92 : 60;
  });

  @HostListener('document:keydown.arrowright')
  onArrow(): void {
    this.continue.emit();
  }
}
