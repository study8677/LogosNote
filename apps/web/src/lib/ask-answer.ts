export type QuestionAnswer = {
  question: string;
  answer: string;
};

export async function answerQuestion(
  question: string,
  ask: (question: string) => Promise<string>,
): Promise<QuestionAnswer> {
  return { question, answer: await ask(question) };
}

export function visibleAnswer(result: QuestionAnswer | null, question: string): string {
  return result?.question === question ? result.answer : "";
}
