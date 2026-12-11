import { Injectable, inject } from '@angular/core';
import { SoundService } from '../components/sound';

@Injectable({
  providedIn: 'root',
})
export class AudioService {
  private readonly sound = inject(SoundService);
  private audio: HTMLAudioElement | null = null;

  private readonly drumroll = new Audio('/sounds/drumroll.mp3');

  load(audioUrl: string): void {
    this.stop();

    this.audio = new Audio(audioUrl);
  }

  async toggle(): Promise<boolean> {
    if (!this.audio) {
      return false;
    }

    if (this.audio.paused) {
      try {
        await this.audio.play();
        return true;
      } catch (error) {
        console.error('Kunne ikke spille lyd:', error);
        return false;
      }
    }

    this.audio.pause();
    return false;
  }

  stop(): void {
    if (!this.audio) {
      return;
    }

    this.audio.pause();
    this.audio.currentTime = 0;
    this.audio = null;
  }

  onEnded(callback: () => void): void {
    this.audio?.addEventListener('ended', callback, {
      once: true,
    });
  }

  onError(callback: () => void): void {
    this.audio?.addEventListener('error', callback, {
      once: true,
    });
  }

  playDrumroll(): void {
    if (this.sound.muted()) {
      return;
    }
    this.drumroll.pause();
    this.drumroll.currentTime = 0;

    this.drumroll.play().catch((error) => {
      console.error('Kunne ikke spille drumroll:', error);
    });
  }

  stopDrumroll(): void {
    this.drumroll.pause();
    this.drumroll.currentTime = 0;
  }
}
