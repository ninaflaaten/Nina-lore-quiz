import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SoundService } from '../components/sound';
import { TeamPicComponent } from '../components/team-pic/team-pic';
import { GameService, MAX_TEAMS } from '../services/game';
import { QuizTeam } from '../models/quiz';

@Component({
  selector: 'app-lobby',
  imports: [TeamPicComponent],
  templateUrl: './lobby.html',
  styleUrl: './lobby.scss',
})
export class LobbyComponent {
  private readonly game = inject(GameService);
  private readonly sound = inject(SoundService);
  private readonly router = inject(Router);

  readonly teams = this.game.teams;
  readonly draft = signal('');
  readonly error = signal('');

  /** Seks plasser; turrekkefølgen er rekkefølgen lagene legges til i. */
  readonly slots = computed(() => {
    const teams = this.teams();
    return Array.from({ length: MAX_TEAMS }, (_, i) => ({ num: i + 1, team: teams[i] as QuizTeam | undefined }));
  });

  onDraft(value: string): void {
    this.draft.set(value);
    this.error.set('');
  }

  add(): void {
    const error = this.game.addTeam(this.draft());
    if (error) {
      this.error.set(error);
      return;
    }
    this.sound.playButton();
    this.draft.set('');
    this.error.set('');
  }

  shuffle(team: QuizTeam): void {
    this.sound.playButton();
    this.game.shuffleTeamPicture(team.id);
  }

  remove(team: QuizTeam): void {
    this.game.removeTeam(team.id);
    this.error.set('');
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
