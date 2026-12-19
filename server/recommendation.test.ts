import { describe, expect, it } from "vitest";
import { recommendProduct } from "../client/src/lib/recommendation";

describe("recommendProduct", () => {
  it("recomenda a categoria com mais respostas", () => {
    expect(recommendProduct(["toy", "phone", "toy", "toolkit", "toy"])).toBe(
      "toy"
    );
  });

  it("resolve empate pelo resultado empatado escolhido mais recentemente", () => {
    expect(recommendProduct(["toolkit", "phone", "phone", "toolkit"])).toBe(
      "toolkit"
    );
    expect(
      recommendProduct(["toolkit", "phone", "phone", "toolkit", "phone"])
    ).toBe("phone");
  });

  it("recusa gerar resultado sem respostas", () => {
    expect(() => recommendProduct([])).toThrow("ao menos uma resposta");
  });
});
