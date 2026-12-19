import type { LucideIcon } from "lucide-react";
import type { GiftCatalogEntry } from "@shared/catalog";
import type { ProductReference } from "@shared/product-references";

/** Categoria do quiz com metadados visuais e campos comerciais vindos do catálogo compartilhado. */
export type GiftProduct = GiftCatalogEntry & {
  icon: LucideIcon;
  /** Sugestão de pesquisa, sempre separada da oferta e dos dados reais da loja. */
  reference?: ProductReference;
};
