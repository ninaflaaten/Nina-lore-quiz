import { Injectable, signal } from '@angular/core';

const MUTED_KEY = 'nina-lore-muted';

@Injectable({
  providedIn: 'root',
})
export class SoundService {
  /** Spill uten lyd: ingen lydeffekter. Huskes ved omlasting midt i spillet. */
  readonly muted = signal(readMuted());

  private readonly buttonSound = new Audio('/sounds/mouseclick.mp3');
  private readonly correctSound = new Audio('/sounds/correct.mp3');
  private readonly failSound = new Audio('/sounds/fail.mp3');

  setMuted(muted: boolean): void {
    this.muted.set(muted);
    try {
      localStorage.setItem(MUTED_KEY, String(muted));
    } catch {
      // Lagring er ikke tilgjengelig: valget gjelder til siden lastes på nytt.
    }
  }

  playButton(): void {
    this.play(this.buttonSound, 'Knappelyden');
  }

  /** Riktig svar. */
  playCorrect(): void {
    this.failSound.pause();
    this.play(this.correctSound, 'Riktig-lyden');
  }

  /** Feil svar (eller tiden er ute). */
  playFail(): void {
    this.correctSound.pause();
    this.play(this.failSound, 'Feil-lyden');
  }

  private play(sound: HTMLAudioElement, name: string): void {
    if (this.muted()) {
      return;
    }
    try {
      sound.currentTime = 0;
      void sound.play().catch((error) => {
        console.warn(`${name} kunne ikke spilles:`, error);
      });
    } catch (error) {
      console.warn(`Feil ved ${name.toLowerCase()}:`, error);
    }
  }
}

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}
