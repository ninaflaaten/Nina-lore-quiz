import { Component, HostListener, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SoundService } from '../components/sound';
import { StarComponent } from '../components/star/star';
import { GameService } from '../services/game';

@Component({
  selector: 'app-home',
  imports: [StarComponent],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly router = inject(Router);
  private readonly sound = inject(SoundService);
  private readonly game = inject(GameService);

  readonly questionCount = computed(() => this.game.questions().length);
  readonly roundCount = computed(() => this.game.rounds().length);

  readonly muted = this.sound.muted;

  /** Lydvalget huskes og gjelder hele quizen. */
  toggleSound(): void {
    this.sound.setMuted(!this.muted());
    this.sound.playButton();
  }

  /** Start med knappen eller Enter. */
  @HostListener('document:keydown.enter')
  start(): void {
    this.sound.playButton();
    this.router.navigate(['/lobby']);
  }
}
