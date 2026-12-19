import { createHmac, timingSafeEqual } from "node:crypto";
import {
  getGiftProduct,
  isGiftProductSaleReady,
  type GiftCatalogEntry,
  type ProductId,
} from "../../shared/catalog";

export type BearPayEnvironment = Record<string, string | undefined>;

export type CheckoutCustomer = {
  name: string;
  email: string;
  phone: string | null;
};

export type ShippingAddress = {
  postalCode: string;
  street: string;
  number: string;
  neighborhood: string;
  complement: string | null;
  city: string;
  state: string;
};

export type CheckoutSubmission = {
  orderId: string;
  productId: ProductId;
  customer: CheckoutCustomer;
  shippingAddress: ShippingAddress;
};

export type CheckoutValidation =
  | { ok: true; value: CheckoutSubmission }
  | { ok: false; message: string };

export type BearPayChargePayload = {
  amount: number;
  method: "pix";
  description: string;
  external_id: string;
  customer: { name: string; email: string; phone?: string };
  metadata: { order_id: string; product_id: ProductId };
  expires_in_minutes: number;
};

export type BearPayCharge = {
  id: string;
  status: string;
  amount?: number;
  pix_code: string;
  pix_qr?: string | null;
  expires_at: string;
  paid_at?: string | null;
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isCheckoutConfigured(env: BearPayEnvironment): boolean {
  return (
    env.BEARPAY_LIVE_ENABLED === "true" &&
    env.BEARPAY_PHYSICAL_PRODUCTS_APPROVED === "true" &&
    Boolean(env.BEARPAY_API_KEY?.trim()) &&
    Boolean(env.BEARPAY_WEBHOOK_SECRET?.trim()) &&
    Boolean(env.DATABASE_URL?.trim())
  );
}

export function isCheckoutAvailable(productId: unknown, env: BearPayEnvironment): boolean {
  const product = getGiftProduct(productId);
  return Boolean(
    product && isCheckoutConfigured(env) && isGiftProductSaleReady(product),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringField(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized && normalized.length <= maxLength ? normalized : null;
}

export function validateCheckoutSubmission(
  body: unknown,
  idempotencyKey: string | null,
): CheckoutValidation {
  if (!isRecord(body)) return { ok: false, message: "Dados do pedido inválidos." };
  const orderId = idempotencyKey?.trim() ?? "";
  if (!uuidPattern.test(orderId)) {
    return { ok: false, message: "Não foi possível identificar o pedido. Recarregue a página e tente novamente." };
  }

  const product = getGiftProduct(body.productId);
  if (!product) return { ok: false, message: "Produto não encontrado." };
  if (!isRecord(body.customer) || !isRecord(body.shippingAddress)) {
    return { ok: false, message: "Preencha os dados do comprador e do endereço de entrega." };
  }

  const name = stringField(body.customer.name, 120);
  const email = stringField(body.customer.email, 254)?.toLowerCase() ?? null;
  const rawPhone = typeof body.customer.phone === "string" ? body.customer.phone.trim() : "";
  const phoneDigits = rawPhone.replace(/\D/g, "");
  const phone = rawPhone ? phoneDigits : null;
  if (!name || name.length < 2) return { ok: false, message: "Informe o nome completo." };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, message: "Informe um e-mail válido." };
  }
  if (rawPhone && (phoneDigits.length < 10 || phoneDigits.length > 15)) {
    return { ok: false, message: "Confira o telefone informado." };
  }

  const postalCode = stringField(body.shippingAddress.postalCode, 20)?.replace(/\D/g, "") ?? "";
  const street = stringField(body.shippingAddress.street, 150);
  const number = stringField(body.shippingAddress.number, 30);
  const neighborhood = stringField(body.shippingAddress.neighborhood, 100);
  const complement = stringField(body.shippingAddress.complement, 100);
  const city = stringField(body.shippingAddress.city, 100);
  const state = stringField(body.shippingAddress.state, 2)?.toUpperCase() ?? null;
  if (!/^\d{8}$/.test(postalCode) || !street || !number || !neighborhood || !city || !state || !/^[A-Z]{2}$/.test(state)) {
    return { ok: false, message: "Confira o CEP e todos os campos obrigatórios do endereço." };
  }

  return {
    ok: true,
    value: {
      orderId,
      productId: product.id,
      customer: { name, email, phone },
      shippingAddress: {
        postalCode,
        street,
        number,
        neighborhood,
        complement,
        city,
        state,
      },
    },
  };
}

export function buildBearPayChargePayload(
  submission: CheckoutSubmission,
  product: GiftCatalogEntry,
): BearPayChargePayload {
  if (!isGiftProductSaleReady(product) || product.priceCents === null || product.shippingCents === null) {
    throw new Error("Produto sem cadastro comercial completo.");
  }
  const totalCents = product.priceCents + product.shippingCents;
  if (!Number.isSafeInteger(totalCents) || totalCents < 1) {
    throw new Error("Valor total inválido.");
  }

  const customer: BearPayChargePayload["customer"] = {
    name: submission.customer.name,
    email: submission.customer.email,
  };
  if (submission.customer.phone) customer.phone = submission.customer.phone;

  return {
    amount: totalCents / 100,
    method: "pix",
    description: `Presente Certo — ${product.productName}`.slice(0, 140),
    external_id: submission.orderId,
    customer,
    metadata: { order_id: submission.orderId, product_id: product.id },
    expires_in_minutes: 30,
  };
}

export function verifyBearPaySignature(
  rawBody: Uint8Array,
  signature: string | null,
  secret: string,
): boolean {
  if (!signature || !secret) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`;
  if (signature.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

export async function requestBearPayCharge(
  payload: BearPayChargePayload,
  env: BearPayEnvironment,
  fetcher: typeof fetch = fetch,
): Promise<BearPayCharge> {
  if (!isCheckoutConfigured(env) || !env.BEARPAY_API_KEY) {
    throw new Error("Checkout bloqueado por configuração.");
  }

  const response = await fetcher("https://www.bearpay.online/api/v1/charges", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.BEARPAY_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10_000),
  });

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("Resposta inválida da BearPay.");
  }
  if (!response.ok || !isRecord(result)) {
    throw new Error("A BearPay não confirmou a criação da cobrança.");
  }

  const id = stringField(result.id, 120);
  const status = stringField(result.status, 40);
  const pixCode = typeof result.pix_code === "string" ? result.pix_code : "";
  const expiresAt = stringField(result.expires_at, 64);
  const responseAmount = result.amount;
  const responseCents = typeof responseAmount === "number" && Number.isFinite(responseAmount)
    ? Math.round(responseAmount * 100)
    : null;
  const expectedCents = Math.round(payload.amount * 100);
  if (
    !id ||
    !expiresAt ||
    responseCents !== expectedCents ||
    (status !== "pending" && status !== "paid" && status !== "expired") ||
    (status === "pending" && !pixCode)
  ) {
    throw new Error("A resposta da BearPay não contém os dados esperados do Pix.");
  }

  return {
    id,
    status,
    amount: typeof result.amount === "number" ? result.amount : undefined,
    pix_code: pixCode,
    pix_qr: typeof result.pix_qr === "string" ? result.pix_qr : null,
    expires_at: expiresAt,
    paid_at: typeof result.paid_at === "string" ? result.paid_at : null,
  };
}
