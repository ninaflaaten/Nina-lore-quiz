import { Injectable } from '@angular/core';
import { QuizQuestion } from '../models/quiz';

export type AnswerResult = 'correct' | 'almost' | 'wrong';

@Injectable({
  providedIn: 'root',
})
export class AnswerService {
  /**
   * Sjekker et skrevet svar mot `accept` og `acceptAll`.
   * 'almost' = nesten riktig stavet (teller som riktig):
   *   3–5 tegn: maks 1 skrivefeil, 6+ tegn: maks 2, 1–2 tegn og tall: må være helt riktig.
   */
  check(guess: string, question: QuizQuestion): AnswerResult {
    const normalizedGuess = this.normalize(guess);

    if (normalizedGuess === '') {
      return 'wrong';
    }

    const accepted = [...(question.accept ?? []), ...(question.acceptGroups ?? []).flat()].map((answer) =>
      this.normalize(answer),
    );

    if (accepted.includes(normalizedGuess)) {
      return 'correct';
    }

    const groups = question.acceptAll ?? [];
    const allGroupsMentioned =
      groups.length > 0 &&
      groups.every((group) => group.some((term) => normalizedGuess.includes(this.normalize(term))));

    if (allGroupsMentioned) {
      return 'correct';
    }

    // «Begge må nevnes» med skrivefeil: hvert navn kan ha samme toleranse som vanlige svar.
    const allGroupsAlmost =
      groups.length > 0 &&
      groups.every((group) => group.some((term) => this.containsAlmost(normalizedGuess, this.normalize(term))));

    const almost = allGroupsAlmost || accepted.some((answer) => this.isAlmost(normalizedGuess, answer));
    return almost ? 'almost' : 'wrong';
  }

  /** Finnes det en bit av svaret som er (nesten) lik `term`? */
  private containsAlmost(guess: string, term: string): boolean {
    if (guess.includes(term)) {
      return true;
    }
    for (let length = term.length - 2; length <= term.length + 2; length++) {
      for (let start = 0; length > 0 && start + length <= guess.length; start++) {
        if (this.isAlmost(guess.slice(start, start + length), term)) {
          return true;
        }
      }
    }
    return false;
  }

  /** any_of: hvilken gruppe svaret traff (eksakt eller nesten), eller -1. */
  matchGroup(guess: string, groups: string[][]): number {
    const normalizedGuess = this.normalize(guess);
    const exact = groups.findIndex((group) => group.some((answer) => this.normalize(answer) === normalizedGuess));
    if (exact !== -1) {
      return exact;
    }
    return groups.findIndex((group) => group.some((answer) => this.isAlmost(normalizedGuess, this.normalize(answer))));
  }

  /**
   * Små bokstaver, ingen mellomrom og ingen tegnsetting.
   * «  Øksa! » → «øksa», «Macklemore & Ryan Lewis» → «macklemoreryanlewis».
   */
  normalize(answer: string): string {
    return answer
      .normalize('NFC')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]/gu, '');
  }

  private isAlmost(guess: string, answer: string): boolean {
    if (/\d/.test(answer) || /\d/.test(guess)) {
      return false;
    }

    const allowed = answer.length >= 6 ? 2 : answer.length >= 3 ? 1 : 0;
    return allowed > 0 && this.getEditDistance(guess, answer) <= allowed;
  }

  private getEditDistance(first: string, second: string): number {
    const matrix: number[][] = [];

    for (let row = 0; row <= second.length; row++) {
      matrix[row] = [row];
    }

    for (let column = 0; column <= first.length; column++) {
      matrix[0][column] = column;
    }

    for (let row = 1; row <= second.length; row++) {
      for (let column = 1; column <= first.length; column++) {
        if (second.charAt(row - 1) === first.charAt(column - 1)) {
          matrix[row][column] = matrix[row - 1][column - 1];
        } else {
          matrix[row][column] = Math.min(
            matrix[row - 1][column - 1] + 1,
            matrix[row][column - 1] + 1,
            matrix[row - 1][column] + 1,
          );
        }
      }
    }

    return matrix[second.length][first.length];
  }
}
