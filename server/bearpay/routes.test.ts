import { afterEach, describe, expect, it, vi } from "vitest";
import { handleVercelApiRequest } from "./routes";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("BearPay Vercel API routes", () => {
  it("reports the incomplete catalog as unavailable without provider access", async () => {
    vi.stubEnv("BEARPAY_LIVE_ENABLED", "true");
    vi.stubEnv("BEARPAY_PHYSICAL_PRODUCTS_APPROVED", "true");
    vi.stubEnv("BEARPAY_API_KEY", "test-only-not-a-real-key");
    vi.stubEnv("BEARPAY_WEBHOOK_SECRET", "test-only-not-a-real-secret");
    vi.stubEnv("DATABASE_URL", "mysql://example.invalid/db");

    const response = await handleVercelApiRequest(
      new Request("https://shop.test/api?route=checkout/availability&productId=toy"),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ available: false });
  });

  it("blocks a valid Pix request before database or provider access", async () => {
    vi.stubEnv("BEARPAY_LIVE_ENABLED", "false");
    vi.stubEnv("BEARPAY_PHYSICAL_PRODUCTS_APPROVED", "false");

    const response = await handleVercelApiRequest(
      new Request("https://shop.test/api?route=checkout/charges", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": "123e4567-e89b-42d3-a456-426614174000",
        },
        body: JSON.stringify({
          productId: "toy",
          customer: { name: "Pessoa Teste", email: "teste@example.com", phone: "11999999999" },
          shippingAddress: {
            postalCode: "01001000",
            street: "Rua Teste",
            number: "1",
            neighborhood: "Centro",
            complement: "",
            city: "São Paulo",
            state: "SP",
          },
        }),
      }),
    );

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      error: "A compra por Pix ainda não está disponível para este produto.",
    });
  });
});
