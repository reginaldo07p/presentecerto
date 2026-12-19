-- Execute uma vez em um banco MySQL externo persistente antes de ativar o checkout.
-- Não execute no banco compartilhado do projeto Manus.

CREATE TABLE IF NOT EXISTS gift_orders (
  id CHAR(36) NOT NULL,
  externalId VARCHAR(100) NOT NULL,
  productId VARCHAR(32) NOT NULL,
  productName VARCHAR(120) NOT NULL,
  amountCents INT UNSIGNED NOT NULL,
  customerName VARCHAR(120) NOT NULL,
  customerEmail VARCHAR(254) NOT NULL,
  customerPhone VARCHAR(32) NULL,
  shippingAddress JSON NOT NULL,
  status ENUM('pending', 'paid', 'expired') NOT NULL DEFAULT 'pending',
  providerChargeId VARCHAR(120) NULL,
  pixCode TEXT NULL,
  pixExpiresAt DATETIME(3) NULL,
  paidAt DATETIME(3) NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY gift_orders_external_id_unique (externalId),
  KEY gift_orders_status_created (status, createdAt),
  KEY gift_orders_provider_charge (providerChargeId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bearpay_webhook_events (
  eventId VARCHAR(128) NOT NULL,
  eventName VARCHAR(64) NOT NULL,
  externalId VARCHAR(100) NULL,
  receivedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (eventId),
  KEY bearpay_events_external_id (externalId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
