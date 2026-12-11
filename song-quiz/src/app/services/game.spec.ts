import { TestBed } from '@angular/core/testing';
import { GameService } from './game';
import { AnswerService } from './answer';
import { SoundService } from '../components/sound';
import { DEFAULT_QUESTION_SECONDS, getPlayableQuestions, TEAM_IMAGES } from '../data/quiz-data';
import { QuizQuestion } from '../models/quiz';

const question = (id: string): QuizQuestion => {
  const found = getPlayableQuestions().find((q) => q.id === id);
  if (!found) {
    throw new Error(`Fant ikke spørsmålet ${id} i quiz-data.ts`);
  }
  return found;
};

let sound: { playButton: ReturnType<typeof vi.fn>; playCorrect: ReturnType<typeof vi.fn>; playFail: ReturnType<typeof vi.fn> };

function createGame(): GameService {
  sound = { playButton: vi.fn(), playCorrect: vi.fn(), playFail: vi.fn() };
  TestBed.configureTestingModule({ providers: [{ provide: SoundService, useValue: sound }] });
  return TestBed.inject(GameService);
}

function setup(teamCount = 3): GameService {
  const game = createGame();
  const names = ['Rosa Ninjaer', 'Gutta', 'Skurkene', 'Bergensjentene', 'Team Taco', 'Prinsessene'];
  for (let i = 0; i < teamCount; i++) {
    expect(game.addTeam(names[i])).toBeNull();
  }
  game.start();
  return game;
}

/** Hopper fram til spørsmålet med denne id-en (forbi «Hvem leder»-skjermer). */
function goTo(game: GameService, id: string): void {
  let guard = 0;
  while (game.question()?.id !== id && guard++ < 200) {
    if (game.phase() === 'leader') {
      game.continueFromLeader();
    } else {
      game.skip();
    }
  }
  expect(game.question()?.id).toBe(id);
}

const scoreOf = (game: GameService, id: number) => game.teams().find((team) => team.id === id)!.score;

beforeEach(() => {
  localStorage.clear();
});

describe('AnswerService', () => {
  const answers = new AnswerService();

  it('ignorerer store bokstaver, mellomrom og tegnsetting', () => {
    expect(answers.check('  ØKSA! ', question('r1-shining'))).toBe('correct');
    expect(answers.check('Ei   øks.', question('r1-shining'))).toBe('correct');
    expect(answers.check('kniv', question('r1-shining'))).toBe('wrong');
  });

  it('godtar nesten riktig stavet som «almost»', () => {
    expect(answers.check('øksaa', question('r1-shining'))).toBe('almost');
  });

  it('krever helt riktige tall', () => {
    expect(answers.check('7', question('r2-dijkstra'))).toBe('correct');
    expect(answers.check('8', question('r2-dijkstra'))).toBe('wrong');
  });

  it('krever begge filmene, i valgfri rekkefølge og med skrivefeil-toleranse', () => {
    const q = question('r1-barbenheimer');
    expect(answers.check('Oppenheimer og Barbie', q)).toBe('correct');
    expect(answers.check('barbie og openheimer', q)).toBe('almost');
    expect(answers.check('Barbie', q)).toBe('wrong');
  });

  it('«nevn en» godtar alle titlene og finner riktig gruppe', () => {
    const q = question('tv-ghibli');
    expect(answers.check('spirited away', q)).toBe('correct');
    expect(answers.check('chihiro og heksen', q)).toBe('almost');
    const index = answers.matchGroup('spirited away', q.acceptGroups!);
    expect(q.acceptGroups![index][0]).toBe('Chihiro og heksene');
  });
});

describe('Gibberish-kortet', () => {
  it('godtar løsningen, men ikke tulleteksten på kortet', () => {
    const q = question('r2-gibberish-party');
    const answers = new AnswerService();
    expect(answers.check('Er det her det er party?', q)).toBe('correct');
    expect(answers.check('er det her det er parti', q)).toBe('almost');
    expect(answers.check(q.gibberish!, q)).toBe('wrong');
  });
});

describe('GameService – lag', () => {
  it('gir laget valgt farge, eller neste ledige hvis fargen er tatt', () => {
    const game = createGame();
    const lilla = game.freeColors().find((color) => color.name === 'Lilla');
    game.addTeam('A', lilla);
    game.addTeam('B', lilla);
    expect(game.teams()[0].pic.bg).toBe(lilla?.bg);
    expect(game.teams()[1].pic.bg).not.toBe(lilla?.bg);
    expect(game.freeColors()).toHaveLength(4);
  });

  it('avviser tomt navn, likt navn og lag nummer 7', () => {
    const game = createGame();
    expect(game.addTeam('   ')).toBe('Skriv inn et lagnavn først.');
    expect(game.addTeam('Gutta')).toBeNull();
    expect(game.addTeam('gutta')).toBe('Det laget finnes allerede.');
    ['A', 'B', 'C', 'D', 'E'].forEach((name) => expect(game.addTeam(name)).toBeNull());
    expect(game.addTeam('F')).toBe('Det er allerede 6 lag.');
  });

  it('alle lag får hvert sitt lagbilde, også etter shuffle', () => {
    const game = createGame();
    ['A', 'B', 'C', 'D', 'E', 'F'].forEach((name) => game.addTeam(name));
    const before = game.teams()[0].pic.src;
    game.shuffleTeamPicture(game.teams()[0].id);
    const pictures = game.teams().map((team) => team.pic.src);
    expect(pictures[0]).not.toBe(before);
    expect(pictures.every((src) => TEAM_IMAGES.includes(src ?? ''))).toBe(true);
    expect(new Set(pictures).size).toBe(6);
  });

  it('kan fjerne lag', () => {
    const game = createGame();
    game.addTeam('A');
    game.addTeam('B');
    game.removeTeam(game.teams()[0].id);
    expect(game.teams().map((team) => team.name)).toEqual(['B']);
  });
});

describe('GameService – spillflyt', () => {
  it('turen går videre ved hvert nytt spørsmål', () => {
    const game = setup(3);
    const ids = game.teams().map((team) => team.id);
    expect(game.activeTeamId()).toBe(ids[0]);
    game.skip();
    expect(game.activeTeamId()).toBe(ids[1]);
    game.skip();
    expect(game.activeTeamId()).toBe(ids[2]);
  });

  it('tomt svar gir feilmelding og går ikke videre', () => {
    const game = setup();
    goTo(game, 'r1-shining');
    expect(game.submitText('   ')).toBe('empty');
    expect(game.phase()).toBe('answer');
  });

  it('riktig svar gir 1 poeng, viser fasit og spiller riktig-lyden', () => {
    const game = setup();
    goTo(game, 'r1-shining');
    const team = game.activeTeamId()!;
    expect(game.submitText('Øksa')).toBe('correct');
    expect(scoreOf(game, team)).toBe(1);
    expect(game.phase()).toBe('done');
    expect(game.revealed()).toBe(true);
    expect(sound.playCorrect).toHaveBeenCalled();
  });

  it('nesten riktig gir også poeng', () => {
    const game = setup();
    goTo(game, 'r1-shining');
    expect(game.submitText('øksaa')).toBe('almost');
    expect(game.almost()).toBe(true);
    expect(game.winnerId()).not.toBeNull();
  });

  it('feil svar → stjeling, og stjeleren får poenget', () => {
    const game = setup(3);
    goTo(game, 'r1-shining');
    const [, b] = game.teams().filter((t) => t.id !== game.activeTeamId());
    expect(game.submitText('kniv')).toBe('wrong');
    expect(sound.playFail).toHaveBeenCalled();
    expect(game.phase()).toBe('steal');
    game.steal(b.id);
    expect(game.stealing()).toBe(true);
    game.submitText('øks');
    expect(scoreOf(game, b.id)).toBe(1);
  });

  it('et spørsmål kan bare stjeles én gang', () => {
    const game = setup(4);
    goTo(game, 'r1-shining');
    game.submitText('feil');
    game.steal(game.stealers()[0].id);
    game.submitText('også feil');
    expect(game.phase()).toBe('done');
    expect(game.winnerId()).toBeNull();
  });

  it('«Ingen» avslutter uten poeng', () => {
    const game = setup(3);
    goTo(game, 'r1-shining');
    game.submitText('feil');
    game.nobody();
    expect(game.phase()).toBe('done');
    expect(game.teams().every((t) => t.score === 0)).toBe(true);
  });

  it('Scream gir −1, og feil svaralternativ kan ikke velges igjen', () => {
    const game = setup(3);
    goTo(game, 'r1-wazzup');
    const first = game.activeTeamId()!;
    game.pickOption(0); // Scream
    expect(scoreOf(game, first)).toBe(-1);
    expect(game.lastPenalty()?.drink).toContain('Scream');
    expect(game.phase()).toBe('steal');

    const stealer = game.stealers()[0];
    game.steal(stealer.id);
    game.pickOption(0); // allerede feil → ignoreres
    expect(game.phase()).toBe('answer');
    game.pickOption(1); // Scary Movie
    expect(scoreOf(game, stealer.id)).toBe(1);
  });

  it('Hopp over gir ingen poeng', () => {
    const game = setup(3);
    game.skip();
    expect(game.teams().every((t) => t.score === 0)).toBe(true);
  });

  it('«Hvem leder» vises etter hver runde, og til slutt sluttresultat', () => {
    const game = setup(2);
    const rounds = [...new Set(game.questions().filter((q) => !q.onlyIfCorrect).map((q) => q.round))];
    const leaderScreens: number[] = [];
    let guard = 0;
    while (game.phase() !== 'final' && guard++ < 300) {
      if (game.phase() === 'leader') {
        leaderScreens.push(game.leaderRound()!);
        game.continueFromLeader();
      } else {
        game.skip();
      }
    }
    expect(leaderScreens).toEqual(rounds);
    expect(game.phase()).toBe('final');
  });

  it('oppfølgeren kommer når forrige spørsmål ble besvart riktig', () => {
    const game = setup(2);
    goTo(game, 'r1-barbenheimer');
    game.submitText('Barbie og Oppenheimer');
    game.next();
    expect(game.question()?.id).toBe('r1-barbenheimer-navn');
  });

  it('oppfølgeren hoppes over når ingen svarte riktig', () => {
    const game = setup(2);
    goTo(game, 'r1-barbenheimer');
    game.skip();
    expect(game.question()?.id).not.toBe('r1-barbenheimer-navn');
  });
});

describe('GameService – prank og klokke', () => {
  it('prank: feil på «oppgaven» gir PRANK!, så det egentlige spørsmålet med klokke', () => {
    const game = setup(2);
    goTo(game, 'r2-bergen-prank');
    expect(game.prankStep()).toBe(0);
    expect(game.deadline()).toBeNull(); // ingen klokke på oppgaven

    expect(game.submitPrankSetup('ulriken og fløyen')).toBe('prank');
    expect(game.prankStep()).toBe(1);
    expect(game.teams().every((t) => t.score === 0)).toBe(true);

    game.advancePrank();
    expect(game.prankStep()).toBe(2);
    expect(game.deadline()).not.toBeNull();
  });

  it('prank: alle 7 fjell gir poeng', () => {
    const game = setup(2);
    goTo(game, 'r2-bergen-prank');
    const team = game.activeTeamId()!;
    const answer = 'Fløyen, Ulriken, Løvstakken, Damsgårdsfjellet, Lyderhorn, Sandviksfjellet, Rundemanen';
    expect(game.submitPrankSetup(answer)).toBe('won');
    expect(scoreOf(game, team)).toBe(1);
  });

  it('vanlige spørsmål får standardtiden på klokka', () => {
    const game = setup(2);
    goTo(game, 'r1-shining');
    expect(game.timerSeconds()).toBe(DEFAULT_QUESTION_SECONDS);
    if (DEFAULT_QUESTION_SECONDS > 0) {
      const left = game.deadline()! - Date.now();
      expect(left).toBeGreaterThan((DEFAULT_QUESTION_SECONDS - 2) * 1000);
    }
  });

  it('pause stopper klokka, og den fortsetter der den slapp', () => {
    vi.useFakeTimers();
    try {
      const game = setup(2);
      goTo(game, 'r1-shining');
      const total = game.timerSeconds() * 1000;
      vi.advanceTimersByTime(10_000);
      game.togglePause();
      expect(game.deadline()).toBeNull();
      expect(game.pausedMs()).toBe(total - 10_000);

      vi.advanceTimersByTime(60_000);
      game.togglePause();
      expect(game.pausedMs()).toBeNull();
      expect(game.deadline()! - Date.now()).toBe(total - 10_000);

      // Neste spørsmål starter alltid med klokka i gang.
      game.togglePause();
      game.skip();
      expect(game.pausedMs()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('når tiden er ute: ingen poeng, fasit vises og feil-lyden spilles', () => {
    const game = setup(2);
    goTo(game, 'r1-shining');
    game.timeUp();
    expect(game.phase()).toBe('done');
    expect(game.timedOut()).toBe(true);
    expect(game.revealed()).toBe(true);
    expect(sound.playFail).toHaveBeenCalled();
  });
});

describe('GameService – lagring', () => {
  it('fortsetter på samme spørsmål og med samme poeng etter omlasting', () => {
    const game = setup(2);
    goTo(game, 'r1-shining');
    game.submitText('øks');
    TestBed.tick(); // lagring skjer i en effect
    const saved = { index: game.index(), scores: game.teams().map((t) => t.score) };

    TestBed.resetTestingModule();
    const reloaded = createGame();
    expect(reloaded.index()).toBe(saved.index);
    expect(reloaded.teams().map((t) => t.score)).toEqual(saved.scores);
    expect(reloaded.phase()).toBe('done');
    expect(sound.playCorrect).not.toHaveBeenCalled(); // ingen lyd ved omlasting
  });
});
