import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import type { BearPayCharge, CheckoutSubmission } from "./core";
import type { ProductId } from "../../shared/catalog";
import type { ShippingAddress } from "./core";

export type OrderStatus = "pending" | "paid" | "expired";

type DateValue = Date | string | null;

export type OrderRecord = {
  id: string;
  externalId: string;
  productId: ProductId;
  productName: string;
  amountCents: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  shippingAddress: ShippingAddress;
  status: OrderStatus;
  providerChargeId: string | null;
  pixCode: string | null;
  pixExpiresAt: DateValue;
  paidAt: DateValue;
  createdAt: Date | string;
};

interface OrderRow extends RowDataPacket {
  id: string;
  externalId: string;
  productId: ProductId;
  productName: string;
  amountCents: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  shippingAddress: string | ShippingAddress;
  status: OrderStatus;
  providerChargeId: string | null;
  pixCode: string | null;
  pixExpiresAt: DateValue;
  paidAt: DateValue;
  createdAt: Date | string;
}

let pool: Pool | null = null;

function getPool(): Pool {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL ausente.");
  if (!pool) {
    pool = mysql.createPool({
      uri: url,
      waitForConnections: true,
      connectionLimit: 1,
      maxIdle: 1,
      idleTimeout: 10_000,
      queueLimit: 10,
      enableKeepAlive: true,
    });
  }
  return pool;
}

function normalizeAddress(value: string | ShippingAddress): ShippingAddress {
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as ShippingAddress;
    } catch {
      throw new Error("Endereço de entrega armazenado inválido.");
    }
  }
  return value;
}

function mapOrder(row: OrderRow): OrderRecord {
  return { ...row, shippingAddress: normalizeAddress(row.shippingAddress) };
}

const orderSelect = `
  SELECT id, externalId, productId, productName, amountCents,
         customerName, customerEmail, customerPhone, shippingAddress,
         status, providerChargeId, pixCode, pixExpiresAt, paidAt, createdAt
  FROM gift_orders`;

function isDuplicateKey(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "ER_DUP_ENTRY";
}

export async function createOrGetOrder(
  submission: CheckoutSubmission,
  productName: string,
  amountCents: number,
): Promise<OrderRecord> {
  const connectionPool = getPool();
  try {
    await connectionPool.execute(
      `INSERT INTO gift_orders
        (id, externalId, productId, productName, amountCents, customerName,
         customerEmail, customerPhone, shippingAddress, status, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))`,
      [
        submission.orderId,
        submission.orderId,
        submission.productId,
        productName,
        amountCents,
        submission.customer.name,
        submission.customer.email,
        submission.customer.phone,
        JSON.stringify(submission.shippingAddress),
      ],
    );
  } catch (error) {
    if (!isDuplicateKey(error)) throw error;
  }

  const [rows] = await connectionPool.execute<OrderRow[]>(`${orderSelect} WHERE id = ? LIMIT 1`, [submission.orderId]);
  if (rows.length === 0) throw new Error("Não foi possível persistir o pedido.");
  return mapOrder(rows[0]);
}

export async function updateOrderCharge(orderId: string, charge: BearPayCharge): Promise<void> {
  const status: OrderStatus = charge.status === "paid" ? "paid" : charge.status === "expired" ? "expired" : "pending";
  const expiresAt = charge.expires_at ? new Date(charge.expires_at) : null;
  const paidAt = charge.paid_at ? new Date(charge.paid_at) : null;
  if (expiresAt && Number.isNaN(expiresAt.getTime())) throw new Error("Expiração Pix inválida.");
  await getPool().execute(
    `UPDATE gift_orders
     SET providerChargeId = ?, pixCode = ?, pixExpiresAt = ?, status = ?,
         paidAt = COALESCE(?, paidAt), updatedAt = CURRENT_TIMESTAMP(3)
     WHERE id = ?`,
    [charge.id, charge.pix_code || null, expiresAt, status, paidAt, orderId],
  );
}

export async function findOrderById(orderId: string): Promise<OrderRecord | null> {
  const [rows] = await getPool().execute<OrderRow[]>(`${orderSelect} WHERE id = ? LIMIT 1`, [orderId]);
  return rows.length ? mapOrder(rows[0]) : null;
}

export async function processWebhookEvent(input: {
  eventId: string;
  eventName: string;
  externalId: string;
  chargeId: string;
  status: "paid" | "expired";
  paidAt: string | null;
}): Promise<"processed" | "duplicate"> {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    try {
      await connection.execute(
        `INSERT INTO bearpay_webhook_events (eventId, eventName, externalId, receivedAt)
         VALUES (?, ?, ?, CURRENT_TIMESTAMP(3))`,
        [input.eventId, input.eventName, input.externalId],
      );
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      await connection.rollback();
      return "duplicate";
    }

    const paidAt = input.paidAt ? new Date(input.paidAt) : null;
    if (paidAt && Number.isNaN(paidAt.getTime())) throw new Error("Data de pagamento inválida.");
    await connection.execute<ResultSetHeader>(
      `UPDATE gift_orders
       SET providerChargeId = COALESCE(providerChargeId, ?),
           status = CASE
             WHEN status = 'paid' THEN 'paid'
             WHEN ? = 'paid' THEN 'paid'
             ELSE 'expired'
           END,
           paidAt = CASE
             WHEN ? = 'paid' THEN COALESCE(?, paidAt, CURRENT_TIMESTAMP(3))
             ELSE paidAt
           END,
           updatedAt = CURRENT_TIMESTAMP(3)
       WHERE externalId = ?
         AND (providerChargeId IS NULL OR providerChargeId = ?)`,
      [input.chargeId, input.status, input.status, paidAt, input.externalId, input.chargeId],
    );
    await connection.commit();
    return "processed";
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function listMerchantOrders(limit: number, offset: number): Promise<OrderRecord[]> {
  const [rows] = await getPool().execute<OrderRow[]>(
    `${orderSelect} ORDER BY createdAt DESC LIMIT ? OFFSET ?`,
    [limit, offset],
  );
  return rows.map(mapOrder);
}
