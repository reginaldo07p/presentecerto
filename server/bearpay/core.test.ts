import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  buildBearPayChargePayload,
  isCheckoutAvailable,
  isCheckoutConfigured,
  requestBearPayCharge,
  validateCheckoutSubmission,
  verifyBearPaySignature,
} from "./core";
import type { GiftCatalogEntry } from "../../shared/catalog";

const liveButNotApproved = {
  BEARPAY_LIVE_ENABLED: "true",
  BEARPAY_PHYSICAL_PRODUCTS_APPROVED: "false",
  BEARPAY_API_KEY: "not-a-real-key",
  BEARPAY_WEBHOOK_SECRET: "not-a-real-secret",
  DATABASE_URL: "mysql://example.invalid/db",
};

const approvedConfig = {
  ...liveButNotApproved,
  BEARPAY_PHYSICAL_PRODUCTS_APPROVED: "true",
};

const readyToy: GiftCatalogEntry = {
  id: "toy",
  name: "Brinquedos",
  shortName: "Brinquedo",
  tone: "lavender",
  description: "Descrição de categoria.",
  tagline: "Diversão",
  productName: "Produto de demonstração para teste",
  imageUrl: "/products/teste.png",
  priceCents: 12_990,
  shippingCents: 1_500,
  details: "Produto fictício usado exclusivamente em teste automatizado.",
  availabilityConfirmed: true,
  imageCommercialUseConfirmed: true,
  saleEnabled: true,
};

const sampleSubmission = {
  orderId: "123e4567-e89b-42d3-a456-426614174000",
  productId: "toy" as const,
  customer: { name: "Pessoa Teste", email: "teste@example.com", phone: "11999999999" },
  shippingAddress: {
    postalCode: "01001000",
    street: "Rua Teste",
    number: "1",
    neighborhood: "Centro",
    complement: null,
    city: "São Paulo",
    state: "SP",
  },
};

describe("BearPay checkout safeguards", () => {
  it("keeps live checkout disabled unless every explicit gate is enabled", () => {
    expect(isCheckoutConfigured({})).toBe(false);
    expect(isCheckoutConfigured(liveButNotApproved)).toBe(false);
    expect(isCheckoutConfigured(approvedConfig)).toBe(true);
  });

  it("does not make any provider request while a gate is closed", async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(
      requestBearPayCharge(
        {
          amount: 144.9,
          method: "pix",
          description: "Teste local",
          external_id: sampleSubmission.orderId,
          customer: { name: "Pessoa Teste", email: "teste@example.com" },
          metadata: { order_id: sampleSubmission.orderId, product_id: "toy" },
          expires_in_minutes: 30,
        },
        liveButNotApproved,
        fetcher,
      ),
    ).rejects.toThrow("Checkout bloqueado");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("prepares a Pix payload in reais from integer cents and excludes CPF", () => {
    const payload = buildBearPayChargePayload(sampleSubmission, readyToy);
    expect(payload.amount).toBe(144.9);
    expect(payload.method).toBe("pix");
    expect(payload.external_id).toBe(sampleSubmission.orderId);
    expect(payload.customer).not.toHaveProperty("document");
    expect(payload.metadata.product_id).toBe("toy");
  });

  it("rejects customer checkout data without a valid idempotency UUID", () => {
    const result = validateCheckoutSubmission(
      { productId: "toy", customer: {}, shippingAddress: {} },
      "not-a-uuid",
    );
    expect(result.ok).toBe(false);
  });

  it("never advertises the incomplete production catalog as available", () => {
    expect(isCheckoutAvailable("toy", approvedConfig)).toBe(false);
  });

  it("verifies the exact raw-body HMAC signature and rejects tampering", () => {
    const raw = Buffer.from('{"id":"evt_test","event":"charge.paid"}');
    const secret = "test-only-secret";
    const signature = `sha256=${createHmac("sha256", secret).update(raw).digest("hex")}`;
    expect(verifyBearPaySignature(raw, signature, secret)).toBe(true);
    expect(verifyBearPaySignature(Buffer.from(`${raw.toString()} `), signature, secret)).toBe(false);
    expect(verifyBearPaySignature(raw, null, secret)).toBe(false);
  });

  it("rejects a provider response with a mismatched total or unsupported status", async () => {
    const payload = {
      amount: 144.9,
      method: "pix" as const,
      description: "Teste local",
      external_id: sampleSubmission.orderId,
      customer: { name: "Pessoa Teste", email: "teste@example.com" },
      metadata: { order_id: sampleSubmission.orderId, product_id: "toy" as const },
      expires_in_minutes: 30,
    };
    for (const result of [
      { id: "ch_mock_amount", status: "pending", amount: 1, pix_code: "000201", expires_at: "2026-12-12T18:00:00.000Z" },
      { id: "ch_mock_status", status: "processing", amount: 144.9, pix_code: "000201", expires_at: "2026-12-12T18:00:00.000Z" },
    ]) {
      const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify(result), { status: 201 }),
      );
      await expect(requestBearPayCharge(payload, approvedConfig, fetcher)).rejects.toThrow(
        "não contém os dados esperados",
      );
    }
  });

  it("accepts a simulated provider response without contacting production", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "ch_test_mock",
          status: "pending",
          amount: 144.9,
          pix_code: "000201TESTE",
          pix_qr: null,
          expires_at: "2026-12-12T18:00:00.000Z",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      ),
    );
    const charge = await requestBearPayCharge(
      {
        amount: 144.9,
        method: "pix",
        description: "Teste local",
        external_id: sampleSubmission.orderId,
        customer: { name: "Pessoa Teste", email: "teste@example.com" },
        metadata: { order_id: sampleSubmission.orderId, product_id: "toy" },
        expires_in_minutes: 30,
      },
      approvedConfig,
      fetcher,
    );

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(charge.id).toBe("ch_test_mock");
    expect(charge.pix_code).toBe("000201TESTE");
  });
});
