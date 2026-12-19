import { timingSafeEqual } from "node:crypto";
import { getGiftProduct } from "../../shared/catalog";
import {
  buildBearPayChargePayload,
  isCheckoutAvailable,
  validateCheckoutSubmission,
  verifyBearPaySignature,
  requestBearPayCharge,
  type BearPayCharge,
  type CheckoutSubmission,
} from "./core";
import {
  createOrGetOrder,
  findOrderById,
  listMerchantOrders,
  processWebhookEvent,
  updateOrderCharge,
  type OrderRecord,
} from "./db";

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const MAX_WEBHOOK_BYTES = 128 * 1024;

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: JSON_HEADERS });
}

function methodNotAllowed(allow: string): Response {
  return new Response(JSON.stringify({ error: "Método não permitido." }), {
    status: 405,
    headers: { ...JSON_HEADERS, Allow: allow },
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.name : "UnknownError";
}

function sameAddress(a: OrderRecord["shippingAddress"], b: OrderRecord["shippingAddress"]): boolean {
  return (
    a.postalCode === b.postalCode &&
    a.street === b.street &&
    a.number === b.number &&
    a.neighborhood === b.neighborhood &&
    a.complement === b.complement &&
    a.city === b.city &&
    a.state === b.state
  );
}

function orderMatchesSubmission(order: OrderRecord, submission: CheckoutSubmission, amountCents: number): boolean {
  return (
    order.productId === submission.productId &&
    order.amountCents === amountCents &&
    order.customerName === submission.customer.name &&
    order.customerEmail.toLowerCase() === submission.customer.email.toLowerCase() &&
    order.customerPhone === submission.customer.phone &&
    sameAddress(order.shippingAddress, submission.shippingAddress)
  );
}

function safeEqualString(actual: string, expected: string): boolean {
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

function formatOrderStatus(order: OrderRecord) {
  return {
    orderId: order.id,
    status: order.status,
    expiresAt: order.pixExpiresAt,
    amountCents: order.amountCents,
  };
}

async function handleAvailability(url: URL, request: Request): Promise<Response> {
  if (request.method !== "GET") return methodNotAllowed("GET");
  return json({ available: isCheckoutAvailable(url.searchParams.get("productId"), process.env) });
}

async function handleCreateCharge(request: Request): Promise<Response> {
  if (request.method !== "POST") return methodNotAllowed("POST");
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 20_000) return json({ error: "Pedido excede o limite permitido." }, 413);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Formato de pedido inválido." }, 400);
  }

  const validation = validateCheckoutSubmission(body, request.headers.get("idempotency-key"));
  if (!validation.ok) return json({ error: validation.message }, 400);
  const submission = validation.value;
  if (!isCheckoutAvailable(submission.productId, process.env)) {
    return json({ error: "A compra por Pix ainda não está disponível para este produto." }, 503);
  }

  const product = getGiftProduct(submission.productId);
  if (!product || product.priceCents === null || product.shippingCents === null || !product.productName) {
    return json({ error: "O cadastro deste produto ainda não está completo." }, 503);
  }
  const amountCents = product.priceCents + product.shippingCents;
  let order: OrderRecord;
  try {
    order = await createOrGetOrder(submission, product.productName, amountCents);
  } catch (error) {
    console.error("[BearPay] Order persistence failed:", errorMessage(error));
    return json({ error: "Não foi possível registrar o pedido agora." }, 503);
  }

  if (!orderMatchesSubmission(order, submission, amountCents)) {
    return json({ error: "Esta chave de pedido já está associada a outros dados." }, 409);
  }
  if (order.status === "paid") return json(formatOrderStatus(order));
  if (order.status === "pending" && order.pixCode && order.pixExpiresAt) {
    const expiry = order.pixExpiresAt instanceof Date
      ? order.pixExpiresAt.getTime()
      : new Date(order.pixExpiresAt).getTime();
    if (Number.isFinite(expiry) && expiry > Date.now()) {
      return json({ ...formatOrderStatus(order), pixCode: order.pixCode });
    }
  }

  let charge: BearPayCharge;
  try {
    charge = await requestBearPayCharge(
      buildBearPayChargePayload(submission, product),
      process.env,
    );
    await updateOrderCharge(order.id, charge);
  } catch (error) {
    console.error("[BearPay] Charge request failed:", errorMessage(error));
    return json({ error: "Não foi possível gerar o Pix. Tente novamente em instantes." }, 502);
  }

  const updated = await findOrderById(order.id);
  return json(
    updated
      ? { ...formatOrderStatus(updated), pixCode: updated.pixCode }
      : {
          orderId: order.id,
          status: charge.status === "paid" ? "paid" : "pending",
          expiresAt: charge.expires_at,
          amountCents,
          pixCode: charge.pix_code,
        },
    201,
  );
}

async function handleOrderStatus(request: Request, orderId: string): Promise<Response> {
  if (request.method !== "GET") return methodNotAllowed("GET");
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return json({ error: "Pedido não encontrado." }, 404);
  try {
    const order = await findOrderById(orderId);
    if (!order) return json({ error: "Pedido não encontrado." }, 404);
    return json(formatOrderStatus(order));
  } catch (error) {
    console.error("[BearPay] Order status lookup failed:", errorMessage(error));
    return json({ error: "Não foi possível consultar o pedido agora." }, 503);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function handleWebhook(request: Request): Promise<Response> {
  if (request.method !== "POST") return methodNotAllowed("POST");
  const secret = process.env.BEARPAY_WEBHOOK_SECRET?.trim();
  if (!secret) return json({ error: "Webhook não configurado." }, 503);

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_WEBHOOK_BYTES) return json({ error: "Webhook excede o limite permitido." }, 413);
  const rawBody = new Uint8Array(await request.arrayBuffer());
  if (rawBody.byteLength > MAX_WEBHOOK_BYTES) return json({ error: "Webhook excede o limite permitido." }, 413);
  if (!verifyBearPaySignature(rawBody, request.headers.get("x-bearpay-signature"), secret)) {
    return json({ error: "Assinatura inválida." }, 401);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(new TextDecoder().decode(rawBody));
  } catch {
    return json({ error: "JSON de webhook inválido." }, 400);
  }
  if (!isRecord(payload) || !isRecord(payload.data)) return json({ error: "Webhook inválido." }, 400);
  const eventId = typeof payload.id === "string" ? payload.id : "";
  const eventName = typeof payload.event === "string" ? payload.event : "";
  const headerEvent = request.headers.get("x-bearpay-event");
  if (!eventId || eventId.length > 128 || !eventName || (headerEvent && headerEvent !== eventName)) {
    return json({ error: "Identificação do webhook inválida." }, 400);
  }
  if (eventName !== "charge.paid" && eventName !== "charge.expired") {
    return json({ received: true, ignored: true });
  }

  const charge = payload.data;
  const externalId = typeof charge.external_id === "string" ? charge.external_id : "";
  const chargeId = typeof charge.id === "string" ? charge.id : "";
  const expectedStatus = eventName === "charge.paid" ? "paid" : "expired";
  if (!externalId || !chargeId || charge.status !== expectedStatus) {
    return json({ error: "Dados de cobrança inválidos." }, 400);
  }

  try {
    const result = await processWebhookEvent({
      eventId,
      eventName,
      externalId,
      chargeId,
      status: expectedStatus,
      paidAt: typeof charge.paid_at === "string" ? charge.paid_at : null,
    });
    return json({ received: true, duplicate: result === "duplicate" });
  } catch (error) {
    console.error("[BearPay] Webhook processing failed:", errorMessage(error));
    return json({ error: "Falha ao registrar o webhook." }, 503);
  }
}

async function handleMerchantOrders(request: Request, url: URL): Promise<Response> {
  if (request.method !== "GET") return methodNotAllowed("GET");
  const token = process.env.ORDER_ADMIN_TOKEN?.trim();
  if (!token || token.length < 32) return json({ error: "Acesso administrativo não configurado." }, 503);
  const authorization = request.headers.get("authorization") ?? "";
  if (!safeEqualString(authorization, `Bearer ${token}`)) return json({ error: "Não autorizado." }, 401);

  const requestedLimit = Number.parseInt(url.searchParams.get("limit") ?? "50", 10);
  const requestedOffset = Number.parseInt(url.searchParams.get("offset") ?? "0", 10);
  const limit = Number.isFinite(requestedLimit) ? Math.min(100, Math.max(1, requestedLimit)) : 50;
  const offset = Number.isFinite(requestedOffset) ? Math.max(0, requestedOffset) : 0;
  try {
    const orders = await listMerchantOrders(limit, offset);
    return json({
      orders: orders.map(order => ({
        orderId: order.id,
        productId: order.productId,
        productName: order.productName,
        amountCents: order.amountCents,
        status: order.status,
        customer: {
          name: order.customerName,
          email: order.customerEmail,
          phone: order.customerPhone,
        },
        shippingAddress: order.shippingAddress,
        createdAt: order.createdAt,
        paidAt: order.paidAt,
      })),
      limit,
      offset,
    });
  } catch (error) {
    console.error("[BearPay] Merchant orders lookup failed:", errorMessage(error));
    return json({ error: "Não foi possível consultar os pedidos agora." }, 503);
  }
}

export async function handleVercelApiRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const route = (url.searchParams.get("route") ?? "").replace(/^\/+|\/+$/g, "");

  if (route === "checkout/availability") return handleAvailability(url, request);
  if (route === "checkout/charges") return handleCreateCharge(request);
  if (route === "checkout/webhook") return handleWebhook(request);
  const orderMatch = route.match(/^checkout\/orders\/([0-9a-f-]{36})$/i);
  if (orderMatch) return handleOrderStatus(request, orderMatch[1]);
  if (route === "merchant/orders") return handleMerchantOrders(request, url);

  if (route.startsWith("checkout/") || route.startsWith("merchant/")) {
    return json({ error: "Método ou rota não suportada." }, 404);
  }
  return json({ error: "Rota não encontrada." }, 404);
}
