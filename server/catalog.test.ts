import { describe, expect, it } from "vitest";
import {
  giftCatalog,
  isGiftProductSaleReady,
  type GiftCatalogEntry,
} from "../shared/catalog";
import {
  getHolidayPriceCents,
  HOLIDAY_DISCOUNT_PERCENT,
  productReferences,
} from "../shared/product-references";

const completeOffer: GiftCatalogEntry = {
  ...giftCatalog[0],
  productName: "Produto confirmado pela loja",
  imageUrl: "/produto-real.webp",
  priceCents: 12990,
  shippingCents: 0,
  details: "Informações comerciais confirmadas.",
  availabilityConfirmed: true,
  imageCommercialUseConfirmed: true,
  saleEnabled: true,
};

describe("isGiftProductSaleReady", () => {
  it("keeps every category out of sale by default", () => {
    expect(giftCatalog.every(product => product.availabilityConfirmed)).toBe(true);
    expect(giftCatalog.every(product => !isGiftProductSaleReady(product))).toBe(true);
  });

  it("applies the approved midpoint Christmas discount to regular prices", () => {
    expect(HOLIDAY_DISCOUNT_PERCENT).toBe(50);
    expect(getHolidayPriceCents(3999)).toBe(2000);
    expect(getHolidayPriceCents(8635)).toBe(4318);
    expect(Object.values(productReferences).every(reference =>
      getHolidayPriceCents(reference.regularPriceCents) < reference.regularPriceCents,
    )).toBe(true);
  });

  it("accepts an explicitly approved, complete offer", () => {
    expect(isGiftProductSaleReady(completeOffer)).toBe(true);
  });

  it.each([
    ["disabled sale", { saleEnabled: false }],
    ["unconfirmed availability", { availabilityConfirmed: false }],
    ["unconfirmed image rights", { imageCommercialUseConfirmed: false }],
    ["missing product", { productName: null }],
    ["missing image", { imageUrl: null }],
    ["non-HTTPS external image", { imageUrl: "http://example.com/product.webp" }],
    ["missing price", { priceCents: null }],
    ["zero price", { priceCents: 0 }],
    ["missing shipping", { shippingCents: null }],
    ["missing details", { details: null }],
  ] as const)("blocks an incomplete offer (%s)", (_reason, changes) => {
    expect(isGiftProductSaleReady({ ...completeOffer, ...changes })).toBe(false);
  });

  it("has one traceable owner-provided image and price reference per category without enabling real sales", () => {
    expect(Object.keys(productReferences).sort()).toEqual(giftCatalog.map(item => item.id).sort());
    expect(Object.values(productReferences).every(reference =>
      reference.imageUrl.startsWith("/images/gift-references/") &&
      reference.imageSourceUrl.startsWith("/images/gift-references/") &&
      reference.imageLicenseNote.includes("Foto enviada pelo proprietário") &&
      reference.priceSources.length > 0 &&
      reference.regularPriceCents > 0,
    )).toBe(true);
    expect(giftCatalog.every(item => !item.saleEnabled)).toBe(true);
  });
});
