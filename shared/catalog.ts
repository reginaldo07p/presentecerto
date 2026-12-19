export type ProductId =
  | "toy"
  | "accessories"
  | "boardgame"
  | "phone"
  | "headphones"
  | "smartwatch"
  | "toolkit"
  | "knives"
  | "cookware";

export type GiftCatalogEntry = {
  id: ProductId;
  name: string;
  shortName: string;
  tone: string;
  description: string;
  tagline: string;
  /** Nome exato do produto físico cadastrado para venda. */
  productName: string | null;
  /** Caminho público no site ou URL HTTPS da foto real do produto. */
  imageUrl: string | null;
  /** Valores comerciais em centavos, sem ponto flutuante. */
  priceCents: number | null;
  /** Frete fixo definido pela loja; zero só quando frete grátis for real. */
  shippingCents: number | null;
  details: string | null;
  /** Evidência de que a unidade está realmente disponível para venda. */
  availabilityConfirmed: boolean;
  /** Confirmação da licença/permissão da foto própria usada na oferta real. */
  imageCommercialUseConfirmed: boolean;
  /** Precisa ser ligado manualmente após cadastrar os dados reais. */
  saleEnabled: boolean;
};

/**
 * Catálogo das nove categorias escolhidas. A loja informou alta disponibilidade;
 * os campos transacionais ficam vazios até confirmar SKU, imagem comercial, frete
 * e ativação de venda.
 */
export const giftCatalog: readonly GiftCatalogEntry[] = [
  {
    id: "toy",
    name: "Brinquedos",
    shortName: "Brinquedo",
    tone: "lavender",
    description: "Para soltar a imaginação, descobrir brincadeiras e criar boas memórias.",
    tagline: "Diversão que vira lembrança",
    productName: null,
    imageUrl: null,
    priceCents: null,
    shippingCents: null,
    details: null,
    availabilityConfirmed: true,
    imageCommercialUseConfirmed: false,
    saleEnabled: false,
  },
  {
    id: "accessories",
    name: "Acessórios",
    shortName: "Acessório",
    tone: "peach",
    description: "Um detalhe cheio de personalidade para acompanhar o estilo de quem você ama.",
    tagline: "Um toque com a cara dela",
    productName: null,
    imageUrl: null,
    priceCents: null,
    shippingCents: null,
    details: null,
    availabilityConfirmed: true,
    imageCommercialUseConfirmed: false,
    saleEnabled: false,
  },
  {
    id: "boardgame",
    name: "Jogos de tabuleiro",
    shortName: "Jogo de tabuleiro",
    tone: "mint",
    description: "Convide todo mundo para a mesa: boas conversas e uma partida animada.",
    tagline: "Mais tempo junto, mais diversão",
    productName: null,
    imageUrl: null,
    priceCents: null,
    shippingCents: null,
    details: null,
    availabilityConfirmed: true,
    imageCommercialUseConfirmed: false,
    saleEnabled: false,
  },
  {
    id: "phone",
    name: "Celulares",
    shortName: "Celular",
    tone: "blue",
    description: "Tecnologia para registrar momentos, conversar e ficar por dentro de tudo.",
    tagline: "Conectado aos bons momentos",
    productName: null,
    imageUrl: null,
    priceCents: null,
    shippingCents: null,
    details: null,
    availabilityConfirmed: true,
    imageCommercialUseConfirmed: false,
    saleEnabled: false,
  },
  {
    id: "headphones",
    name: "Fones de ouvido",
    shortName: "Fone de ouvido",
    tone: "lilac",
    description: "A trilha sonora preferida sempre por perto, com conforto para curtir cada momento.",
    tagline: "O mundo no ritmo dela",
    productName: null,
    imageUrl: null,
    priceCents: null,
    shippingCents: null,
    details: null,
    availabilityConfirmed: true,
    imageCommercialUseConfirmed: false,
    saleEnabled: false,
  },
  {
    id: "smartwatch",
    name: "Smartwatches",
    shortName: "Smartwatch",
    tone: "yellow",
    description: "Um companheiro prático para acompanhar o dia a dia com um toque de tecnologia.",
    tagline: "Praticidade em cada hora",
    productName: null,
    imageUrl: null,
    priceCents: null,
    shippingCents: null,
    details: null,
    availabilityConfirmed: true,
    imageCommercialUseConfirmed: false,
    saleEnabled: false,
  },
  {
    id: "toolkit",
    name: "Kits de caixa de ferramentas",
    shortName: "Kit de ferramentas",
    tone: "sand",
    description: "Para quem gosta de colocar a mão na massa e ter a ferramenta certa por perto.",
    tagline: "Feito para quem faz acontecer",
    productName: null,
    imageUrl: null,
    priceCents: null,
    shippingCents: null,
    details: null,
    availabilityConfirmed: true,
    imageCommercialUseConfirmed: false,
    saleEnabled: false,
  },
  {
    id: "knives",
    name: "Kits de facas",
    shortName: "Kit de facas",
    tone: "rose",
    description: "Uma escolha especial para quem gosta de preparar, experimentar e compartilhar.",
    tagline: "Inspiração para a cozinha",
    productName: null,
    imageUrl: null,
    priceCents: null,
    shippingCents: null,
    details: null,
    availabilityConfirmed: true,
    imageCommercialUseConfirmed: false,
    saleEnabled: false,
  },
  {
    id: "cookware",
    name: "Kits de panelas",
    shortName: "Kit de panelas",
    tone: "sage",
    description: "Mais praticidade para as receitas do dia a dia e os encontros à mesa.",
    tagline: "Receitas boas começam aqui",
    productName: null,
    imageUrl: null,
    priceCents: null,
    shippingCents: null,
    details: null,
    availabilityConfirmed: true,
    imageCommercialUseConfirmed: false,
    saleEnabled: false,
  },
];

export function getGiftProduct(id: unknown): GiftCatalogEntry | undefined {
  if (typeof id !== "string") return undefined;
  return giftCatalog.find(product => product.id === id);
}

export function isGiftProductSaleReady(product: GiftCatalogEntry): boolean {
  if (!product.saleEnabled) return false;
  if (product.availabilityConfirmed !== true) return false;
  if (product.imageCommercialUseConfirmed !== true) return false;
  if (!product.productName?.trim() || !product.details?.trim()) return false;
  if (!Number.isSafeInteger(product.priceCents) || (product.priceCents ?? 0) <= 0) return false;
  if (!Number.isSafeInteger(product.shippingCents) || (product.shippingCents ?? -1) < 0) return false;

  const imageUrl = product.imageUrl?.trim();
  if (!imageUrl) return false;
  if (imageUrl.startsWith("/") && !imageUrl.startsWith("//")) return true;
  try {
    return new URL(imageUrl).protocol === "https:";
  } catch {
    return false;
  }
}
