import { QuizQuestion, QuizRound } from '../models/quiz';
import { TODO_QUESTIONS } from './todo-questions';

/**
 * ============================================================
 *  NINA LORE QUIZ – ALLE SPØRSMÅL OG SVAR
 * ============================================================
 *
 * Her kan du endre spørsmål, svar og godkjente svar uten å røre koden.
 *
 *  - accept:   godkjente svar. Store/små bokstaver, mellomrom og
 *              tegnsetting ignoreres («Øksa!» = «øksa»).
 *  - options:  4 svaralternativer → flervalg. correct = 0, 1, 2 eller 3.
 *  - penalty:  minuspoeng for et svaralternativ, f.eks. { 0: -1 }.
 *  - media:    bilde/gif/lyd. Filene ligger i public/assets/.
 *              Mangler filen, vises en plassholder i stedet.
 *
 * Plassholdere (TODO) ligger i todo-questions.ts.
 */

/** Slå den engelske emoji-bonusrunden av/på. */
export const ENABLE_ENGLISH_EMOJI_ROUND = true;

/** Slå alt drikkeinnhold av/på (slurker på «Hvem leder» og Scream-fella). */
export const DRINKING_MODE: boolean = true;

/**
 * Antall slurker lederlaget deler ut på «Hvem leder»-skjermen.
 * Veksler annenhver gang: 1. runde 6, 2. runde 7, 3. runde 6 …
 */
export const SIPS_FOR_LEADER: number[] = [6, 7];

/**
 * Nedtelling på vanlige spørsmål (sekunder). Sett til 0 for å skru av klokka
 * (da er det bare klokke i speedrundene). Et spørsmål kan overstyre med `tid: 45`.
 */
export const DEFAULT_QUESTION_SECONDS: number = 30;

/** Sekunder per sang i speedrundene (gjett sangen). */
export const SPEED_ROUND_SECONDS = 20;

/**
 * Rundene spilles i rekkefølgen de står her, og vises som «RUNDE 1», «RUNDE 2» …
 * etter plasseringen (tallet `number` er bare koblingen til spørsmålene).
 */
export const ROUNDS: QuizRound[] = [
  { number: 1, title: 'Film og skrekk', icon: '🎬', color: 'linear-gradient(140deg,#ff4d5e,#7a1f6b)', enabled: true },
  { number: 7, title: 'Film og TV', icon: '📺', color: 'linear-gradient(140deg,#3fb8ff,#6b3cff)', enabled: true },
  { number: 2, title: 'Spill, nerding og nostalgi', icon: '🎮', color: 'linear-gradient(140deg,#38e08c,#1f6fa8)', enabled: true },
  { number: 3, title: 'Musikk', icon: '🎵', color: 'linear-gradient(140deg,#ff4fa3,#ff9a3c)', enabled: true },
  { number: 4, title: 'Karpe-universet', icon: '🧢', color: 'linear-gradient(140deg,#ff9a3c,#c2185b)', enabled: true },
  // timerSeconds gjør runden til en speedrunde med nedtelling per spørsmål.
  { number: 5, title: 'Gjett sangen – norsk edition', icon: '🎶', color: 'linear-gradient(140deg,#ff4fa3,#6b3cff)', enabled: true, timerSeconds: SPEED_ROUND_SECONDS },
  { number: 6, title: 'Gjett sangen – engelsk edition', icon: '🎶', color: 'linear-gradient(140deg,#7fe3ff,#ff4fa3)', bonus: true, enabled: ENABLE_ENGLISH_EMOJI_ROUND, timerSeconds: SPEED_ROUND_SECONDS },
];

/** Lagfargene: navn, hovedfarge (prikker og vinnernavn) og overgang (kort og lagbilder). */
export interface TeamColor {
  name: string;
  main: string;
  bg: string;
}

/**
 * Lagene skrives inn i lobbyen. Hvert lag får neste ledige farge herfra (hvis ikke en annen velges)
 * og et tilfeldig bilde fra TEAM_IMAGES.
 * Babyrosa står sist, så de to rosa fargene ikke kommer rett etter hverandre.
 */
export const TEAM_COLORS: TeamColor[] = [
  { name: 'Knallrosa', main: '#EC4899', bg: 'linear-gradient(180deg,#F472B6,#DB2777)' },
  { name: 'Gul', main: '#FACC15', bg: 'linear-gradient(180deg,#FDE68A,#F5B800)' },
  { name: 'Blå', main: '#60A5FA', bg: 'linear-gradient(180deg,#93C5FD,#3B82F6)' },
  { name: 'Oransje', main: '#FB923C', bg: 'linear-gradient(180deg,#FDBA74,#F97316)' },
  { name: 'Lilla', main: '#A78BFA', bg: 'linear-gradient(180deg,#C4B5FD,#8B5CF6)' },
  { name: 'Babyrosa', main: '#FFB1D8', bg: 'linear-gradient(180deg,#FFD0E7,#FF8FC6)' },
];

/** Hovedfargen til et lag, ut fra overgangen laget har på bildet sitt. */
export function teamMainColor(bg: string): string {
  return TEAM_COLORS.find((color) => color.bg === bg)?.main ?? '#ffffff';
}

/**
 * Lagbildene (i public/assets/). Ingen to lag får samme.
 * Legg til flere ved å legge fila i mappa og skrive navnet her.
 */
export const TEAM_IMAGES: string[] = [
  'assets/Accurate_emoji.png',
  'assets/blunk.webp',
  'assets/Cute_emoji.png',
  'assets/Cute_peace_emoji.png',
  'assets/emo_harflipp.gif',
  'assets/Jaa_emoji.png',
  'assets/langfinger.gif',
  'assets/rulleoyne_propell.gif',
  'assets/Say_whaat_emoji.png',
  'assets/vifter_foetter.gif',
];

/** Bilder som må forstørres litt for å se like store ut som de andre. */
export const TEAM_IMAGE_SCALE: Record<string, number> = {
  'assets/langfinger.gif': 1.35,
  'assets/rulleoyne_propell.gif': 1.2,
};

/** Temaene som ruller i det rosa båndet på forsiden. */
export const LORE_TICKER = [
  'SKREKKFILMER',
  'ROSA',
  'SPIDER-MAN',
  'TOM HOLLAND',
  'BUBLIZZ',
  'TITANIC',
  '2000-BANGERS',
  'MOVIESTARPLANET',
  'SCOOBY-DOO',
  'THAILAND',
  'HUNDER',
  'GLITTER',
];

const QUESTIONS: QuizQuestion[] = [
  // ============ RUNDE 1 – FILM OG SKREKK ============
  {
    id: 'r1-shining',
    round: 1,
    type: 'text',
    prompt: 'Hva mangler i dette bildet?',
    media: {
      kind: 'image',
      src: 'assets/shining_uten_oks.jpg',
      revealSrc: 'assets/the_shining_reveal.webp',
      alt: 'Scene fra The Shining der noe er fjernet',
    },
    accept: ['øksa', 'øks', 'en øks', 'ei øks', 'øksen'],
    answerText: 'Øksa',
  },
  {
    id: 'r1-wazzup',
    round: 1,
    type: 'choice',
    prompt: 'Fra hvilken film kommer denne ikoniske replikken?',
    media: { kind: 'gif', src: 'assets/wazzup.gif', alt: 'Wazzup-scenen' },
    options: ['Scream', 'Scary Movie', 'Not Another Teen Movie', 'I Know What You Did Last Summer'],
    correct: 1,
    penalty: { 0: -1 },
    // Vises i stedet for vanlig minuspoeng-tekst når DRINKING_MODE er på.
    drinkMessage: { 0: 'Scream?! −1 poeng og drikk 2!' },
  },
  {
    id: 'r1-barbenheimer',
    round: 1,
    type: 'text',
    prompt: 'Hvilke to filmer hadde premiere fredag 21. juli 2023?',
    subtitle: 'Begge må nevnes!',
    media: {
      kind: 'image',
      src: 'assets/barbenheimer_kino.jpg',
      revealSrc: 'assets/barbenheimer_fasit.jpg',
      alt: 'Kino med premiere fredag 21. juli 2023',
    },
    acceptAll: [['barbie'], ['oppenheimer']],
    accept: ['barbenheimer'],
    answerText: 'Barbie og Oppenheimer',
  },
  {
    // Oppfølger: vises bare hvis noen svarte riktig på spørsmålet over.
    id: 'r1-barbenheimer-navn',
    round: 1,
    type: 'text',
    onlyIfCorrect: 'r1-barbenheimer',
    prompt: 'Hva kalte man kombinasjonen?',
    media: {
      kind: 'image',
      src: 'assets/barbenheimer_fasit.jpg',
      alt: 'Barbie og Oppenheimer side om side',
    },
    subtitle: 'Bonusspørsmål fordi dere visste det!',
    accept: ['barbenheimer'],
    answerText: 'Barbenheimer',
  },

  {
    id: 'r1-meangirls',
    round: 1,
    type: 'choice',
    prompt: 'I filmen Mean Girls har de rosa på én bestemt ukedag. Hvilken?',
    media: {
      kind: 'gif',
      src: 'assets/meangirls.gif',
      alt: 'Scene fra Mean Girls der jentene har på seg rosa',
    },
    options: ['Mandag', 'Onsdag', 'Fredag', 'Søndag'],
    correct: 1,
  },
  {
    id: 'r1-pennywise',
    round: 1,
    type: 'text',
    prompt: 'Hvilken kjekk mann gjemmer seg bak denne masken?',
    media: {
      kind: 'gif',
      src: 'assets/pennywise.gif',
      revealSrc: 'assets/bill_skardsgard.gif',
      alt: 'Pennywise fra It',
    },
    accept: ['bill skarsgård', 'bill skarsgard', 'bill skarsgaard'],
    answerText: 'Bill Skarsgård',
  },
  // Runde 1, spørsmål 7 (Kjente filmreplikker) → se todo-questions.ts

  // ============ RUNDE 2 – SPILL, NERDING OG NOSTALGI ============

  {
    id: 'r2-scooby',
    round: 2,
    type: 'choice',
    prompt: 'Hvilken rase er Scooby-Doo?',
    media: { kind: 'gif', src: 'assets/scooby_doo.gif', alt: 'Scooby-Doo' },
    options: ['Grand danois', 'Dobermann', 'Bernhardiner', 'Leonberger'],
    correct: 0,
  },
  {
    id: 'r2-bublizz',
    round: 2,
    type: 'text',
    prompt: 'Hva er dette?',
    // Uskarpt bilde til fasiten vises, da byttes det til det skarpe.
    media: {
      kind: 'image',
      fit: 'contain',
      alt: 'Uskarpt bilde av noe',
      src: 'assets/bublizz_1_veldig_uskarp.jpg',
      revealSrc: 'assets/bublizz_4_fasit.jpg',
    },
    accept: ['bublizz'],
    answerText: 'Bublizz',
  },
  {
    id: 'r2-dijkstra',
    round: 2,
    type: 'text',
    prompt: 'Hva er den totale vekten på korteste vei fra A til E?',
    subtitle: 'Bruk Dijkstra. Svar med ett tall.',
    media: {
      kind: 'graph',
      alt: 'Graf med nodene A til E og vektede kanter',
      graph: {
        nodes: [
          { id: 'A', x: 100, y: 260 },
          { id: 'B', x: 300, y: 110 },
          { id: 'C', x: 300, y: 420 },
          { id: 'D', x: 500, y: 110 },
          { id: 'E', x: 680, y: 300 },
        ],
        edges: [
          { from: 'A', to: 'B', weight: 4 },
          { from: 'A', to: 'C', weight: 1 },
          { from: 'C', to: 'B', weight: 2 },
          { from: 'B', to: 'D', weight: 1 },
          { from: 'C', to: 'D', weight: 5 },
          { from: 'D', to: 'E', weight: 3 },
          { from: 'C', to: 'E', weight: 8 },
        ],
        solutionPath: ['A', 'C', 'B', 'D', 'E'],
      },
    },
    accept: ['7', 'sju', 'syv'],
    answerText: '7 (A → C → B → D → E)',
  },
  {
    id: 'r2-singha',
    round: 2,
    type: 'text',
    prompt: 'Hva heter denne ølen?',
    subtitle: 'Ingen svaralternativer!',
    media: {
      kind: 'image',
      fit: 'contain',
      src: 'assets/ol_vanskelig.png',
      revealSrc: 'assets/ol_fasit.png',
      alt: 'Ølflaske der navnet er sladdet',
    },
    accept: ['singha', 'singha beer', 'singha øl'],
    answerText: 'Singha',
  },
  {
    id: 'r2-dahls',
    round: 2,
    type: 'text',
    prompt: 'Hvilken øl ble i 2023 kåret til Europas beste øl?',
    media: { kind: 'gif', src: 'assets/beer.gif', revealSrc: 'assets/dahls.png', revealFit: 'contain', alt: 'Øl' },
    accept: ['dahls', 'dahls pils', 'dahl', 'dahls øl', 'e.c. dahls', 'ec dahls pils'],
    answerText: 'Dahls',
  },
  {
    // GIBBERISH: én på laget leser kortet høyt, resten av laget gjetter hva det egentlig betyr.
    id: 'r2-gibberish-party',
    round: 2,
    type: 'gibberish',
    prompt: 'Hva er det egentlig dere hører?',
    subtitle: 'Velg én på laget som leser kortet høyt. Resten av laget gjetter!',
    gibberish: 'ÆDDA HEDDA PATT I',
    accept: ['er det her det er party'],
    answerText: 'Er det her det er party?',
    // Litt ekstra tid, siden laget må velge hvem som skal lese.
    tid: 60,
  },
  {
    // PRANK: ser ut som et vanlig skriv-inn-spørsmål («setup»). Skriv inn det laget sier og trykk
    // SJEKK SVAR. Mangler noen av de 7 → PRANK! legger seg oppå. Klikk/tast → det egentlige spørsmålet.
    id: 'r2-bergen-prank',
    round: 2,
    type: 'prank',
    prank: {
      setup: 'Hva heter de 7 fjellene i Bergen?',
      title: 'PRANK!',
      message: 'Nina kan ikke nevne alle 7 engang, så hvorfor skal dere kunne det?',
      // MÅ SJEKKES AV NINA: hvis laget faktisk nevner alle 7, får de poeng i stedet for PRANK!.
      // Én linje per fjell; alternative navn på samme linje.
      setupAcceptAll: [
        ['fløyen', 'fløien', 'fløyfjellet', 'fløifjellet'],
        ['ulriken'],
        ['løvstakken'],
        ['damsgårdsfjellet'],
        ['lyderhorn', 'kolåsfjellet'],
        ['sandviksfjellet'],
        ['rundemanen', 'blåmanen'],
      ],
    },
    prompt: 'Hvilket fjell har Nina gått opp flest ganger?',
    media: { kind: 'image', src: 'assets/bergen.jpg', alt: 'Bergen' },
    accept: ['fløyen', 'fløien', 'fløyfjellet', 'fløifjellet'],
    answerText: 'Fløyen',
  },

  // ============ RUNDE 3 – MUSIKK ============
  {
    id: 'r3-umbrella',
    round: 3,
    type: 'text',
    prompt: 'Hvilken sang danset Tom Holland til i Lip Sync Battle?',
    media: { kind: 'gif', src: 'assets/umbrella.gif', alt: 'Tom Holland i Lip Sync Battle' },
    accept: ['umbrella'],
    answerText: 'Umbrella',
  },
  {
    id: 'r3-thriftshop',
    round: 3,
    type: 'text',
    prompt: 'Hvilken musikkvideo er dette fra?',
    media: { kind: 'image', src: 'assets/Thrift_shop.png', alt: 'Stillbilde fra en musikkvideo' },
    accept: ['thrift shop'],
    answerText: 'Thrift Shop – Macklemore & Ryan Lewis',
  },
  {
    id: 'r3-telephone',
    round: 3,
    type: 'text',
    prompt: 'Hvilken musikkvideo er dette fra?',
    media: {
      kind: 'image',
      src: 'assets/Telephone_lady_gaga.png',
      alt: 'Stillbilde fra en musikkvideo',
    },
    accept: ['telephone'],
    answerText: 'Telephone – Lady Gaga feat. Beyoncé',
  },
  {
    id: 'r3-whistle',
    round: 3,
    type: 'text',
    prompt: 'Hvilken musikkvideo er dette fra?',
    media: {
      kind: 'image',
      src: 'assets/Whistle_flo_rida.png',
      alt: 'Stillbilde fra en musikkvideo',
    },
    accept: ['whistle'],
    answerText: 'Whistle – Flo Rida',
  },
  {
    id: 'r3-smack-that',
    round: 3,
    type: 'text',
    prompt: 'Hvilken musikkvideo er dette fra?',
    media: {
      kind: 'image',
      src: 'assets/Akon_smack_that.png',
      alt: 'Stillbilde fra en musikkvideo',
    },
    accept: ['smack that'],
    answerText: 'Smack That – Akon feat. Eminem',
  },
  {
    id: 'r3-undergrunn',
    round: 3,
    type: 'text',
    prompt: 'Hvem synger denne sangen?',
    // Teksten vises i bildefeltet til fasiten kommer.
    lines: [
      'Røyk opp, double up, drikk opp ay',
      'Blunt smoke, underdog, TikTok babe',
      'Baby det er vått, ta også slikk opp',
      'Holder fuckings status, er det tips nok ay',
    ],
    media: { kind: 'image', revealSrc: 'assets/undergrunn.jpg', alt: 'Albumcoveret til Undergrunn' },
    // Artisten holder.
    accept: ['undergrunn', 'undergrunn tipp topp', 'tipp topp undergrunn'],
    answerText: 'Undergrunn – Tipp Topp',
  },
  {
    id: 'r3-marstein',
    round: 3,
    type: 'text',
    prompt: 'Hvem er dette?',
    media: {
      kind: 'image',
      src: 'assets/marstein_simpson.jpg',
      revealSrc: 'assets/marstein.jpg',
      position: 'top',
      alt: 'Tegning i Simpsons-stil',
    },
    accept: ['marstein'],
    answerText: 'Marstein',
  },
  {
    id: 'r3-karpe',
    round: 3,
    type: 'text',
    prompt: 'Hvem er dette?',
    media: {
      kind: 'image',
      src: 'assets/karpe_simpsons.jpg',
      revealSrc: 'assets/karpe.jpg',
      position: 'top',
      alt: 'Tegning i Simpsons-stil',
    },
    accept: ['karpe', 'karpe diem', 'magdi og chirag', 'chirag og magdi'],
    answerText: 'Karpe',
  },
  {
    id: 'r3-gjenfodt-kultur',
    round: 3,
    type: 'text',
    prompt: 'Hvem er dette?',
    media: {
      kind: 'image',
      src: 'assets/gjenfodt_kultur_simpsons.jpg',
      revealSrc: 'assets/gjenfodt_kultur.jpg',
      position: '50% 60%',
      alt: 'Tegning i Simpsons-stil',
    },
    accept: ['gjenfødt kultur', 'gjenfodt kultur'],
    answerText: 'Gjenfødt Kultur',
  },
  {
    // Sist i runden, så svaret ikke kommer rett etter sangteksten til Undergrunn.
    id: 'r3-undergrunn-bilde',
    round: 3,
    type: 'text',
    prompt: 'Hvem er dette?',
    media: {
      kind: 'image',
      src: 'assets/undergrunn_simpsons.jpg',
      revealSrc: 'assets/undergrunn_gjengen.jpg',
      alt: 'Tegning i Simpsons-stil',
    },
    accept: ['undergrunn'],
    answerText: 'Undergrunn',
  },
  {
    // Lim inn tekstlinjene selv. Ordet som mangler skrives som ____ (fire understreker).
    id: 'r3-isah-hallo',
    round: 3,
    type: 'lyric',
    prompt: 'Fyll inn det manglende ordet',
    icon: '🎤',
    subtitle: 'Isah og Dutty Dior',
    lines: ['TODO linje 1', 'TODO linje 2', 'TODO linje 3 ____ TODO', 'TODO linje 4'],
    accept: ['hallo'],
    answerText: 'Hallo',
  },
  // Resten av runde 3 (tekstlinjer, guilty pleasure, 2000-bangers) → se todo-questions.ts

  // ============ RUNDE «FILM OG TV» (number: 7, spilles som runde 2) ============
  {
    id: 'tv-supernatural',
    round: 7,
    type: 'text',
    prompt: 'Hvilken TV-serie kommer denne ikoniske duoen fra?',
    media: {
      kind: 'image',
      alt: 'To brødre fra en TV-serie',
      images: ['assets/supernatural.gif', 'assets/supernatural1.webp', 'assets/supernatural5.gif'],
      sticker: 'assets/supernatural4.gif',
    },
    accept: ['supernatural'],
    answerText: 'Supernatural',
  },
  {
    id: 'tv-ff-brian-bil',
    round: 7,
    type: 'choice',
    prompt:
      "Hvilken farge er det på bilen til Brian O'Conner når vi ser ham for første gang i The Fast and the Furious?",
    media: {
      kind: 'image',
      src: 'assets/Fast_car.jpg.jpg',
      revealSrc: 'assets/Fast_car_reveal.jpg',
      alt: "Bilen til Brian O'Conner",
    },
    options: ['Grønn', 'Blå', 'Grå med blå striper', 'Rød'],
    correct: 0,
  },
  {
    id: 'tv-darthmaul',
    round: 7,
    type: 'text',
    prompt: 'Hvem befinner seg bak her?',
    media: {
      kind: 'image',
      src: 'assets/darthmaul.png',
      revealSrc: 'assets/darthmaul_reveal.jpg',
      alt: 'Hvem skjuler seg her?',
    },
    accept: ['darth maul', 'maul'],
    answerText: 'Darth Maul',
  },
  {
    // NEVN EN: alt godtas. Første navn i hver gruppe vises under «Andre dere kunne sagt».
    id: 'tv-ghibli',
    round: 7,
    type: 'any_of',
    prompt: 'Nevn en Studio Ghibli-film!',
    media: { kind: 'gif', fit: 'contain', src: 'assets/studio_ghibli.gif', alt: 'Studio Ghibli' },
    // Vises først (i denne rekkefølgen) under «Andre dere kunne sagt». Filmen laget sa, hoppes over.
    showFirst: [
      'Min nabo Totoro',
      'Chihiro og heksene',
      'Det levende slottet',
      'Ponyo på klippen ved havet',
      'Kikis budservice',
    ],
    acceptGroups: [
      [
        'Nausicaä – prinsessen fra Vindens dal',
        'nausicaä of the valley of the wind',
        'nausicaa of the valley of the wind',
        'nausicaä',
        'nausicaa',
        'prinsessen fra vindens dal',
      ],
      [
        'Laputa – himmelslottet',
        'castle in the sky',
        'laputa',
        'himmelslottet',
        'slottet i himmelen',
      ],
      ['Ildfluens grav', 'grave of the fireflies', 'ildfluenes grav'],
      ['Min nabo Totoro', 'my neighbor totoro', 'totoro'],
      ['Kikis budservice', "kiki's delivery service", 'kiki'],
      ['Dagen i går', 'only yesterday'],
      ['Porco Rosso'],
      ['Ocean Waves'],
      ['Pom Poko'],
      ['Whisper of the Heart'],
      ['Prinsesse Mononoke', 'princess mononoke', 'mononoke'],
      ['Mine naboer Yamada', 'my neighbors the yamadas', 'my neighbours the yamadas'],
      ['Chihiro og heksene', 'spirited away', 'chihiro'],
      ['Katteprinsen', 'the cat returns', 'katten vender tilbake'],
      ['Det levende slottet', 'howls moving castle', "howl's moving castle"],
      ['Jordsjø-krønikene', 'tales from earthsea'],
      ['Ponyo på klippen ved havet', 'ponyo'],
      ['Arriettas hemmelige verden', 'the secret world of arrietty', 'arrietty'],
      ['From Up on Poppy Hill'],
      ['Vinden stiger', 'the wind rises'],
      ['Fortellingen om prinsesse Kaguya', 'the tale of the princess kaguya', 'kaguya'],
      ['Marnie – min hemmelige venninne', 'when marnie was there', 'marnie'],
      ['Earwig and the Witch', 'earwig'],
      ['Gutten og hegren', 'the boy and the heron'],
    ],
  },
  {
    id: 'tv-tvd',
    round: 7,
    type: 'text',
    prompt: 'Hvilken ikonisk TV-serie er dette DVD-coveret fra?',
    media: {
      kind: 'image',
      src: 'assets/tvd_sims.jpg',
      revealSrc: 'assets/tvd.jpg',
      revealFit: 'contain',
      alt: 'DVD-cover gjenskapt i Sims',
    },
    accept: ['the vampire diaries', 'vampire diaries', 'tvd'],
    answerText: 'The Vampire Diaries',
  },
  {
    id: 'tv-potc-skip',
    round: 7,
    type: 'text',
    prompt: 'Hva heter skipet til Jack Sparrow?',
    // Jack vises først, skipet kommer når fasiten vises.
    media: {
      kind: 'gif',
      src: 'assets/jack_sparrow.gif',
      revealSrc: 'assets/black_pearl.gif',
      position: 'left',
      alt: 'Jack Sparrow og skipet hans',
    },
    accept: ['black pearl', 'the black pearl', 'den sorte perle', 'sorte perle'],
    answerText: 'Black Pearl',
  },
  {
    id: 'tv-potc-terning',
    round: 7,
    type: 'text',
    prompt:
      'I Pirates of the Caribbean spiller de et spill på Den flygende hollender. Hva har de i koppene?',
    media: { kind: 'gif', src: 'assets/Liars_dice.gif', alt: 'Spill på Den flygende hollender' },
    accept: ['terninger', 'terning', 'terningene', 'dice'],
    answerText: "Terninger – Liar's Dice",
  },
  {
    id: 'tv-indiana',
    round: 7,
    type: 'text',
    prompt: 'Hvilket dyr er Indiana Jones redd for?',
    icon: '🤠',
    // Gif-en vises først når fasiten vises.
    media: {
      kind: 'image',
      revealSrc: 'assets/snake.gif',
      position: 'right',
      alt: 'Indiana Jones ansikt til ansikt med en slange',
    },
    accept: ['slanger', 'slange', 'snakes'],
    answerText: 'Slanger',
  },

  // ============ RUNDE 4 – KARPE-UNIVERSET ============
  // Fasit og godkjente svar er sjekket av Nina – ikke endre uten at hun ber om det.
  {
    id: 'karpe-pils',
    round: 4,
    type: 'text',
    prompt: 'På Karpe World på Ekebergsletta i sommer hadde Karpe sin egen pils. Hva het den?',
    // Karpe World-bildet vises fra start. Når fasiten vises, kommer pilsen fram foran.
    media: {
      kind: 'image',
      src: 'assets/karpe_world.jpg',
      overlaySrc: 'assets/heisann_hand.png',
      alt: 'Karpe World på Ekebergsletta',
    },
    accept: ['heisann pils', 'heisann'],
    answerText: 'Heisann Pils',
  },
  {
    id: 'karpe-godteri',
    round: 4,
    type: 'text',
    prompt: 'Hvilket godteri har Karpe dedikert en hel sang til?',
    icon: '🍬',
    // Ingen bilde mens lagene gjetter – gif-en vises først når fasiten vises.
    media: { kind: 'image', revealSrc: 'assets/Skittles.gif', alt: 'Skittles' },
    accept: ['skittles'],
    answerText: 'Skittles',
  },

  {
    id: 'karpe-toyota',
    round: 4,
    type: 'text',
    prompt: 'Hvilken bilmodell er «Toyotan til Magdi»?',
    media: {
      kind: 'image',
      src: 'assets/toyota.jpg',
      revealSrc: 'assets/toyota_fasit.jpeg',
      alt: 'Toyota-merket',
    },
    accept: ['corolla', 'toyota corolla'],
    answerText: 'Toyota Corolla – rød, 1997-modell',
  },

  // ============ RUNDE 5 – GJETT SANGEN (EMOJI) ============
  // Bare tittelen må til. Artisten vises i fasiten. words = antall ord i tittelen (vises som hint).
  {
    id: 'r4-olbriller',
    round: 5,
    type: 'emoji',
    prompt: 'Gjett sangen!',
    emoji: '🍺👓',
    words: 1,
    accept: ['ølbriller'],
    answerText: 'Ølbriller – Erik og Kriss',
  },
  {
    id: 'r4-si-ingenting',
    round: 5,
    type: 'emoji',
    prompt: 'Gjett sangen!',
    emoji: '🗣️🤫',
    words: 2,
    accept: ['si ingenting'],
    answerText: 'Si ingenting – Kamelen',
  },
  {
    id: 'r4-toyotan',
    round: 5,
    type: 'emoji',
    prompt: 'Gjett sangen!',
    emoji: '🚘',
    words: 3,
    accept: ['toyotan til magdi', 'toyotaen til magdi'],
    answerText: 'Toyotan til Magdi – Karpe',
  },
  {
    id: 'r4-forelska',
    round: 5,
    type: 'emoji',
    prompt: 'Gjett sangen!',
    emoji: '👱‍♀️💘👨‍🏫',
    words: 3,
    accept: [
      'forelska i lærern',
      'forelska i læreren',
      'forelsket i læreren',
      'forelsket i lærern',
    ],
    answerText: 'Forelska i lærern – The Kids',
  },
  {
    id: 'r4-kongen',
    round: 5,
    type: 'emoji',
    prompt: 'Gjett sangen!',
    emoji: '🤴🌊',
    words: 3,
    accept: ['kongen på havet'],
    answerText: 'Kongen på havet – Kaptein Sabeltann / Terje Formoe',
  },
  {
    id: 'r4-hjerteknuser',
    round: 5,
    type: 'emoji',
    prompt: 'Gjett sangen!',
    emoji: '💔',
    words: 1,
    accept: ['hjerteknuser'],
    answerText: 'Hjerteknuser – Kaizers Orchestra',
  },
  {
    id: 'r4-hvite-menn',
    round: 5,
    type: 'emoji',
    prompt: 'Gjett sangen!',
    emoji: '👨🏼👨🏼5️⃣0️⃣',
    words: 5,
    accept: ['hvite menn som pusher 50', 'hvite menn som pusher femti'],
    answerText: 'Hvite menn som pusher 50 – Karpe',
  },
  {
    id: 'r4-ring-meg',
    round: 5,
    type: 'emoji',
    prompt: 'Gjett sangen!',
    emoji: '📞🙋‍♀️',
    words: 2,
    accept: ['ring meg'],
    answerText: 'Ring meg – Gabrielle',
  },
  {
    id: 'r4-klubbkamel',
    round: 5,
    type: 'emoji',
    prompt: 'Gjett sangen!',
    emoji: '🪩🐪',
    words: 1,
    accept: ['klubbkamel'],
    answerText: 'Klubbkamel',
  },

  // ============ BONUSRUNDE – GUESS THE SONG (ENGELSK) ============
  // Slås av/på med ENABLE_ENGLISH_EMOJI_ROUND øverst i filen.
  {
    id: 'r5-one-time',
    round: 6,
    type: 'emoji',
    prompt: 'Guess the song!',
    emoji: '1️⃣⏳',
    words: 2,
    accept: ['one time'],
    answerText: 'One Time – Justin Bieber',
  },
  {
    id: 'r5-apple-bottom',
    round: 6,
    type: 'emoji',
    prompt: 'Guess the song!',
    emoji: '🍎⬇️👖',
    words: 3,
    accept: ['apple bottom jeans', 'apple bottoms jeans'],
    answerText: 'Apple Bottom Jeans',
  },
  {
    id: 'r5-only-girl',
    round: 6,
    type: 'emoji',
    prompt: 'Guess the song!',
    emoji: '🙍‍♀️🌍',
    words: 2,
    accept: ['only girl', 'only girl in the world'],
    answerText: 'Only Girl',
  },
  {
    id: 'r5-where-them-girls',
    round: 6,
    type: 'emoji',
    prompt: 'Guess the song!',
    emoji: '🤷‍♂️👯‍♀️👯‍♀️',
    words: 4,
    accept: ['where them girls at', 'where dem girls at'],
    answerText: 'Where Them Girls At',
  },
  {
    id: 'r5-stronger',
    round: 6,
    type: 'emoji',
    prompt: 'Guess the song!',
    emoji: '💪➕',
    words: 1,
    accept: ['stronger'],
    answerText: 'Stronger',
  },
  {
    id: 'r5-kiss-me',
    round: 6,
    type: 'emoji',
    prompt: 'Guess the song!',
    emoji: '😚📞',
    words: 5,
    accept: ['kiss me thru the phone', 'kiss me through the phone'],
    answerText: 'Kiss Me Thru the Phone',
  },
  {
    id: 'r5-dynamite',
    round: 6,
    type: 'emoji',
    prompt: 'Guess the song!',
    emoji: '🧨',
    words: 1,
    accept: ['dynamite'],
    answerText: 'Dynamite',
  },
  {
    id: 'r5-fireball',
    round: 6,
    type: 'emoji',
    prompt: 'Guess the song!',
    emoji: '🔥⚽️',
    words: 1,
    accept: ['fireball'],
    answerText: 'Fireball',
  },
  {
    id: 'r5-down',
    round: 6,
    type: 'emoji',
    prompt: 'Guess the song!',
    emoji: '⬇️',
    words: 1,
    accept: ['down'],
    answerText: 'Down',
  },
];

/**
 * Spørsmålene som faktisk spilles: aktive runder, uten TODO-plassholdere,
 * sortert etter runde (rekkefølgen innad i runden beholdes).
 */
export function getPlayableQuestions(): QuizQuestion[] {
  const enabledRounds = ROUNDS.filter((round) => round.enabled).map((round) => round.number);
  const all = [...QUESTIONS, ...TODO_QUESTIONS];

  return enabledRounds.flatMap((roundNumber) =>
    all.filter((question) => question.round === roundNumber && !question.todo && !hasTodoLines(question)),
  );
}

/** Sangtekst-spørsmål hoppes over til TODO-linjene er byttet ut med ekte tekst. */
function hasTodoLines(question: QuizQuestion): boolean {
  return (question.lines ?? []).some((line) => line.includes('TODO'));
}
