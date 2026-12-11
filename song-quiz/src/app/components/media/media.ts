import { Component, OnDestroy, computed, effect, inject, input, output, signal } from '@angular/core';
import { GraphData, QuizQuestion } from '../../models/quiz';
import { AudioService } from '../../services/audio';

interface DrawnEdge {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  mx: number;
  my: number;
  weight: number;
  onPath: boolean;
}

/** Venstre mediefelt (780×520): bilde, gif, trinnvise bilder, lyd, graf eller emoji. */
@Component({
  selector: 'app-media',
  templateUrl: './media.html',
  styleUrl: './media.scss',
})
export class MediaComponent implements OnDestroy {
  private readonly audio = inject(AudioService);

  readonly question = input.required<QuizQuestion>();
  readonly revealed = input(false);
  readonly step = input(0);
  readonly moreClear = output<void>();

  readonly failedSrc = signal<string | null>(null);
  /** Lysbildeserie: hvilket bilde i media.images som vises. */
  readonly slide = signal(0);
  readonly brokenSlides = signal<string[]>([]);
  private slideTimer?: ReturnType<typeof setInterval>;
  readonly playing = signal(false);
  readonly audioFailed = signal(false);

  readonly media = computed(() => this.question().media);

  readonly src = computed(() => {
    const media = this.media();
    if (!media) {
      return '';
    }
    if (media.revealSrc && this.revealed()) {
      return media.revealSrc;
    }
    if (media.steps?.length) {
      return media.steps[Math.min(this.step(), media.steps.length - 1)];
    }
    return media.src ?? '';
  });

  /** Bilder og gif-er fyller hele kortet (beskjæres om formatet ikke passer), hvis ikke fasitbildet har revealFit. */
  readonly fit = computed<'cover' | 'contain'>(() => (this.revealed() && this.media()?.revealFit) || 'cover');

  readonly imageFailed = computed(() => this.failedSrc() === this.src());
  readonly stepCount = computed(() => this.media()?.steps?.length ?? 0);
  readonly hasMoreSteps = computed(() => this.step() < this.stepCount() - 1);

  readonly edges = computed<DrawnEdge[]>(() => {
    const graph = this.media()?.graph;
    return graph ? drawEdges(graph, this.revealed()) : [];
  });

  constructor() {
    // Lysbildeserie: bytt bilde automatisk hvert 3,5 sekund.
    effect(() => {
      const images = this.media()?.images ?? [];
      clearInterval(this.slideTimer);
      this.slide.set(0);
      this.brokenSlides.set([]);
      if (images.length > 1) {
        this.slideTimer = setInterval(() => this.slide.update((i) => (i + 1) % images.length), 3500);
      }
    });

    // Last inn nytt lydklipp når spørsmålet endrer seg.
    effect(() => {
      const media = this.media();
      this.audio.stop();
      this.playing.set(false);
      this.audioFailed.set(false);

      if (media?.kind === 'audio' && media.src) {
        this.audio.load(media.src);
        this.audio.onEnded(() => this.playing.set(false));
        this.audio.onError(() => {
          this.audioFailed.set(true);
          this.playing.set(false);
        });
      }
    });
  }

  async toggleAudio(): Promise<void> {
    const playing = await this.audio.toggle();
    this.playing.set(playing);
  }

  markBroken(src: string): void {
    this.brokenSlides.update((broken) => [...broken, src]);
  }

  ngOnDestroy(): void {
    clearInterval(this.slideTimer);
    this.audio.stop();
  }
}

function drawEdges(graph: GraphData, revealed: boolean): DrawnEdge[] {
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));
  const path = graph.solutionPath ?? [];

  const onPath = (a: string, b: string) =>
    path.some((id, i) => i > 0 && ((path[i - 1] === a && id === b) || (path[i - 1] === b && id === a)));

  return graph.edges.flatMap((edge) => {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    if (!from || !to) {
      return [];
    }
    return [
      {
        x1: from.x,
        y1: from.y,
        x2: to.x,
        y2: to.y,
        mx: (from.x + to.x) / 2,
        my: (from.y + to.y) / 2,
        weight: edge.weight,
        onPath: revealed && onPath(edge.from, edge.to),
      },
    ];
  });
}
