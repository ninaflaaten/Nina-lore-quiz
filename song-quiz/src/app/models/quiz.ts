/**
 * Typer for Nina Lore Quiz.
 * Selve spørsmålene ligger i src/app/data/quiz-data.ts.
 */

/**
 * text   – laget sier svaret, du skriver det inn
 * choice – 4 svarfelt
 * emoji  – gjett sangen fra emojier (skriv inn)
 * lyric  – fyll inn ordet som mangler i en sangtekst (skriv inn)
 * prank  – dramatisk «oppgave» → PRANK! → det egentlige spørsmålet (skriv inn)
 * any_of – «nevn en»: alt i acceptGroups godtas (skriv inn)
 * gibberish – spillekort med tulleord: én på laget leser det høyt, resten gjetter hva det betyr (skriv inn)
 */
export type QuestionType = 'text' | 'choice' | 'emoji' | 'lyric' | 'prank' | 'any_of' | 'gibberish';

export type MediaKind = 'image' | 'gif' | 'audio' | 'graph';

export interface GraphNode {
  id: string;
  x: number;
  y: number;
}

export interface GraphEdge {
  from: string;
  to: string;
  weight: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** Nodene i riktig rute. Markeres rosa når fasiten vises. */
  solutionPath?: string[];
}

export interface QuizMedia {
  kind: MediaKind;
  /** Sti til fil, f.eks. 'assets/wazzup.gif' (ligger i public/assets/). */
  src?: string;
  /** 'cover' fyller hele feltet (standard), 'contain' viser hele bildet. */
  fit?: 'cover' | 'contain';
  /** Beskrivelse av bildet (for skjermlesere). */
  alt?: string;
  /** Flere bilder/gif-er som bytter automatisk (lysbildeserie). */
  images?: string[];
  /** Rundt bilde som henger som en diskokule over høyre side av spørsmålskortet og svinger rolig. */
  sticker?: string;
  /** Bilde som legges OPPÅ hovedbildet når fasiten vises (f.eks. pilsen foran Karpe World). */
  overlaySrc?: string;
  /** Bilde som byttes inn når fasiten vises (f.eks. ølen uten sladd). */
  revealSrc?: string;
  /** 'contain' viser hele fasitbildet i stedet for å beskjære det (f.eks. en flaske). Standard: 'cover'. */
  revealFit?: 'cover' | 'contain';
  /** Hvilken del av bildet som beholdes når det beskjæres (CSS object-position), f.eks. 'right'. Standard: midten. */
  position?: string;
  /** Flere bilder som vises ett og ett med «Vis tydeligere». Siste bilde = fasit. */
  steps?: string[];
  /** Brukes når kind = 'graph'. */
  graph?: GraphData;
}

export interface QuizQuestion {
  id: string;
  round: number;
  type: QuestionType;
  prompt: string;
  subtitle?: string;
  media?: QuizMedia;

  /** Skriv inn / emoji: godkjente svar. Store/små bokstaver, mellomrom og tegnsetting ignoreres. */
  accept?: string[];
  /** Skriv inn: alle gruppene må nevnes (i valgfri rekkefølge). Hver gruppe er alternative skrivemåter. */
  acceptAll?: string[][];
  /** Teksten som vises som fasit. Standard: første svar i accept, eller riktig svaralternativ. */
  answerText?: string;

  /**
   * lyric: tekstlinjene. Ordet som mangler skrives som ____ .
   * text: sangtekst som vises i bildefeltet til fasiten kommer.
   */
  lines?: string[];

  /** prank: det som vises før det egentlige spørsmålet (prompt). */
  prank?: {
    setup: string;
    title: string;
    message: string;
    /** Klarer laget «oppgaven» likevel (alle gruppene nevnt), får de poeng i stedet for PRANK!. */
    setupAcceptAll?: string[][];
  };

  /**
   * any_of: grupper med godkjente svar. Første svar i hver gruppe er navnet som vises
   * (f.eks. under «Andre dere kunne sagt»). Alt i alle gruppene godtas.
   */
  acceptGroups?: string[][];
  /** any_of: disse vises først under «Andre dere kunne sagt» (første navn i en gruppe). */
  showFirst?: string[];

  /** Emoji-spørsmål: antall ord i tittelen (vises som hint). */
  words?: number;

  /** Emoji-spørsmål: emojiene som vises stort. */
  emoji?: string;

  /** gibberish: tulleteksten som står på kortet. Fasiten (answerText) står på baksiden. */
  gibberish?: string;

  /** Flervalg: nøyaktig 4 svaralternativer. */
  options?: string[];
  /** Flervalg: indeksen (0–3) til riktig svar. */
  correct?: number;
  /** Flervalg: minuspoeng per svaralternativ, f.eks. { 0: -1 }. */
  penalty?: Record<number, number>;

  /** Flervalg: drikketekst per svaralternativ (bare når DRINKING_MODE er på). */
  drinkMessage?: Record<number, string>;

  /** Oppfølgingsspørsmål: vises bare hvis noen svarte riktig på spørsmålet med denne id-en. */
  onlyIfCorrect?: string;

  /** Egen tid (sekunder) for dette spørsmålet. Overstyrer standardtiden. */
  tid?: number;

  /** Stor emoji som vises i bildefeltet når spørsmålet ikke har bilde. */
  icon?: string;

  /** true = plassholder som ikke er fylt inn ennå. Hoppes over i quizen. */
  todo?: boolean;
}

export interface QuizRound {
  number: number;
  title: string;
  /** Står det «BONUSRUNDE» i stedet for «RUNDE X» i pillen. */
  bonus?: boolean;
  /** Emoji som vises på spørsmål uten bilde i denne runden (kan overstyres med `icon` på spørsmålet). */
  icon?: string;
  /** Fargeovergang bak emojien på spørsmål uten bilde. */
  color?: string;
  /** Speedrunde: antall sekunder per spørsmål. Uten denne er det ingen klokke. */
  timerSeconds?: number;
  enabled: boolean;
}

/** Utseendet til et lag: emoji på lagfargen (eller et bilde hvis src er satt). */
export interface TeamPicture {
  key: string;
  name: string;
  bg: string;
  emoji?: string;
  src?: string;
  fit?: 'cover' | 'contain';
  pos?: string;
  /** Luft rundt bildet (for emoji-bilder på lagfargen). */
  pad?: boolean;
}

export interface QuizTeam {
  id: number;
  name: string;
  pic: TeamPicture;
  score: number;
}
