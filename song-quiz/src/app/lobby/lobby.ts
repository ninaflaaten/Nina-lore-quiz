import { Component, ElementRef, OnDestroy, computed, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { SoundService } from '../components/sound';
import { TeamPicComponent } from '../components/team-pic/team-pic';
import { GameService, MAX_TEAMS } from '../services/game';
import { QuizTeam } from '../models/quiz';
import { TEAM_COLORS, TeamColor, teamMainColor } from '../data/quiz-data';

@Component({
  selector: 'app-lobby',
  imports: [TeamPicComponent],
  templateUrl: './lobby.html',
  styleUrl: './lobby.scss',
})
export class LobbyComponent implements OnDestroy {
  private readonly game = inject(GameService);
  private readonly sound = inject(SoundService);
  private readonly router = inject(Router);

  readonly teams = this.game.teams;
  readonly colors = TEAM_COLORS;
  readonly maxTeams = MAX_TEAMS;
  readonly questionCount = computed(() => this.game.questions().length);
  readonly full = computed(() => this.teams().length >= MAX_TEAMS);
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  /** Fargen som er klikket på. Gjelder bare så lenge den er ledig. */
  private readonly picked = signal<TeamColor | null>(null);
  /** Fargen neste lag får. */
  readonly nextColor = computed<TeamColor | undefined>(() => {
    const free = this.game.freeColors();
    return free.find((color) => color === this.picked()) ?? free[0];
  });

  readonly draft = signal('');
  readonly error = signal('');

  /** Seks plasser; turrekkefølgen er rekkefølgen lagene legges til i. */
  readonly slots = computed(() => {
    const teams = this.teams();
    return Array.from({ length: MAX_TEAMS }, (_, i) => ({ num: i + 1, team: teams[i] as QuizTeam | undefined }));
  });

  readonly mainColor = teamMainColor;

  isTaken(color: TeamColor): boolean {
    return !this.game.freeColors().includes(color);
  }

  pickColor(color: TeamColor): void {
    this.picked.set(color);
    this.nameInput()?.nativeElement.focus();
  }

  /** «Legg til lag» på den ledige plassen: legg til det som er skrevet, ellers hopp til feltet. */
  addFromSlot(): void {
    if (this.draft().trim()) {
      this.add();
    }
    this.nameInput()?.nativeElement.focus();
  }

  onDraft(value: string): void {
    this.draft.set(value);
    this.error.set('');
  }

  add(): void {
    const error = this.game.addTeam(this.draft(), this.nextColor());
    if (error) {
      this.error.set(error);
      return;
    }
    this.sound.playButton();
    this.draft.set('');
    this.error.set('');
    this.picked.set(null);
  }

  shuffle(team: QuizTeam): void {
    this.sound.playButton();
    this.game.shuffleTeamPicture(team.id);
  }

  remove(team: QuizTeam): void {
    this.game.removeTeam(team.id);
    this.error.set('');
  }

  /** Første klikk på «Nullstill» spør «Sikker?», andre klikk innen tre sekunder fjerner alle lagene. */
  readonly confirmReset = signal(false);
  private confirmTimer?: ReturnType<typeof setTimeout>;

  reset(): void {
    clearTimeout(this.confirmTimer);
    if (!this.confirmReset()) {
      this.confirmReset.set(true);
      this.confirmTimer = setTimeout(() => this.confirmReset.set(false), 3000);
      return;
    }
    this.confirmReset.set(false);
    this.sound.playButton();
    this.game.clearTeams();
    this.draft.set('');
    this.error.set('');
    this.picked.set(null);
    this.nameInput()?.nativeElement.focus();
  }

  ngOnDestroy(): void {
    clearTimeout(this.confirmTimer);
  }

  startQuiz(): void {
    if (this.teams().length === 0) {
      return;
    }
    this.sound.playButton();
    this.game.start();
    this.router.navigate(['/game']);
  }
}
