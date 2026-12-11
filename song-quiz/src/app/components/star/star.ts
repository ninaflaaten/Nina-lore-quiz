import { Component, input } from '@angular/core';

/** Firtakket glitterstjerne. Plasser den med style på verten. */
@Component({
  selector: 'app-star',
  template: `
    <svg
      aria-hidden="true"
      [class.tw]="!slow()"
      [class.tw2]="slow()"
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
    >
      <path d="M12 0C13 7 17 11 24 12C17 13 13 17 12 24C11 17 7 13 0 12C7 11 11 7 12 0Z" [attr.fill]="color()" />
    </svg>
  `,
  styles: `
    :host { position: absolute; display: block; line-height: 0; pointer-events: none; z-index: 2; }
    svg { display: block; }
  `,
})
export class StarComponent {
  readonly size = input(56);
  readonly color = input('#ffffff');
  readonly slow = input(false);
}
