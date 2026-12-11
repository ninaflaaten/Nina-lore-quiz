import { Component, HostListener, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SoundService } from '../components/sound';
import { StarComponent } from '../components/star/star';
import { GameService } from '../services/game';
import { LORE_TICKER } from '../data/quiz-data';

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
  readonly ticker = LORE_TICKER.join(' ✦ ') + ' ✦';

  /** START (eller Enter) spiller med lyd, «Spill uten lyd» uten. */
  @HostListener('document:keydown.enter')
  start(muted = false): void {
    this.sound.setMuted(muted);
    this.sound.playButton();
    this.router.navigate(['/lobby']);
  }
}
