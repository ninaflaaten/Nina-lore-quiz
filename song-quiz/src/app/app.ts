import { Component, HostListener, computed, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

const STAGE_WIDTH = 1920;
const STAGE_HEIGHT = 1080;

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class AppComponent {
  private readonly scale = signal(this.measure());

  readonly transform = computed(() => `translate(-50%, -50%) scale(${this.scale()})`);

  @HostListener('window:resize')
  onResize(): void {
    this.scale.set(this.measure());
  }

  private measure(): number {
    return Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
  }
}
