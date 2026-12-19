import type { ProductId } from "@shared/catalog";
export type { ProductId } from "@shared/catalog";

/** Conta uma indicação por resposta; em empate, vence a opção empatada mais recente. */
export function recommendProduct(answers: ProductId[]): ProductId {
  if (answers.length === 0) {
    throw new Error(
      "O quiz precisa ter ao menos uma resposta para gerar uma recomendação."
    );
  }

  const scores = new Map<ProductId, number>();
  for (const answer of answers)
    scores.set(answer, (scores.get(answer) ?? 0) + 1);
  const highestScore = Math.max(...scores.values());

  for (let index = answers.length - 1; index >= 0; index -= 1) {
    if (scores.get(answers[index]) === highestScore) return answers[index];
  }

  return answers[answers.length - 1];
}
