/**
 * A Student passes a Quiz when their score meets that Quiz's own pass mark.
 * Both are fractions of 1 (0.7 is 70%); meeting the mark exactly is a pass.
 */
export function isQuizPassed(score: number, passingScore: number): boolean {
  return score >= passingScore;
}
