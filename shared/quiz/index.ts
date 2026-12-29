import { AthleteLevel, QuizConfig } from "../types";
import { QUIZ_LEVEL_THRESHOLDS } from "../constants";

/**
 * Pure quiz scoring calculation from questionId -> points map
 */
export function calculateQuizTotalScore(answers: Record<string, number>): number {
  return Object.values(answers).reduce((sum, pts) => sum + (Number(pts) || 0), 0);
}

/**
 * Pure athlete level classification based on configurable thresholds
 */
export function classifyAthleteLevel(
  score: number,
  intermediateThreshold: number = QUIZ_LEVEL_THRESHOLDS.intermediate,
  advancedThreshold: number = QUIZ_LEVEL_THRESHOLDS.advanced
): AthleteLevel {
  if (score >= advancedThreshold) {
    return "ADVANCED";
  }
  if (score >= intermediateThreshold) {
    return "INTERMEDIATE";
  }
  return "BEGINNER";
}


/**
 * Scores answers given as question id -> index of the chosen option. Returns
 * null when a question is unanswered or an index does not exist, so a request
 * cannot invent its own points.
 */
export function scoreQuizAnswers(
  questions: QuizConfig["questions"],
  answers: Record<string, number>
): number | null {
  const points: Record<string, number> = {};
  for (const question of questions) {
    const option = question.options[answers[question.id]];
    if (!option) return null;
    points[question.id] = option.points;
  }
  return calculateQuizTotalScore(points);
}
