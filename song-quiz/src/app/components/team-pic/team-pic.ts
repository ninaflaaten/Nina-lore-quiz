import { Component, computed, input, signal } from '@angular/core';
import { TEAM_IMAGE_SCALE } from '../../data/quiz-data';
import { TeamPicture } from '../../models/quiz';

/** Lagets emoji (eller bilde) på lagfargen. */
@Component({
  selector: 'app-team-pic',
  template: `
    <span class="pic" [class.round]="round()" [class.bare]="bare()" [style.background]="bare() ? null : pic().bg" [attr.aria-label]="alt() || null" [attr.role]="alt() ? 'img' : null">
      @if (pic().src && !failed()) {
        <img
          [src]="pic().src"
          [alt]="alt()"
          [style.object-fit]="pic().fit ?? 'cover'"
          [style.object-position]="pic().pos ?? 'center'"
          [style.scale]="scale()"
          [class.pad]="pic().pad && !bare()"
          (error)="failedSrc.set(pic().src ?? null)"
        />
      } @else {
        <span class="emoji" aria-hidden="true">{{ pic().emoji || initial() }}</span>
      }
    </span>
  `,
  styles: `
    :host { display: block; width: 100%; height: 100%; }
    .pic { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; overflow: hidden; container-type: size; }
    .pic.round { border-radius: 50%; }
    .pic.bare { overflow: visible; }
    .pic.bare .emoji { font-size: 88cqmin; }
    img { display: block; width: 100%; height: 100%; }
    img.pad { padding: 12%; box-sizing: border-box; filter: drop-shadow(0 4px 6px rgba(13, 7, 16, 0.35)); }
    .emoji {
      font-size: 58cqmin; line-height: 1; color: #0d0710;
      font-family: 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', 'Unbounded', sans-serif;
    }
  `,
})
export class TeamPicComponent {
  readonly pic = input.required<TeamPicture>();
  readonly alt = input('');
  readonly round = input(false);
  /** Bare emojien, uten lagfarge og sirkel bak. */
  readonly bare = input(false);

  readonly failedSrc = signal<string | null>(null);
  readonly failed = computed(() => this.failedSrc() === this.pic().src);
  readonly scale = computed(() => TEAM_IMAGE_SCALE[this.pic().src ?? ''] ?? null);
  readonly initial = computed(() => this.pic().name.charAt(0).toUpperCase());
}
