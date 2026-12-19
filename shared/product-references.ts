import type { ProductId } from "./catalog";

export type ProductReferenceSource = {
  seller: string;
  priceCents: number;
  url: string;
};

export type ProductReference = {
  candidateName: string;
  details: string;
  imageUrl: string;
  imageAlt: string;
  imageSourceUrl: string;
  imageLicenseNote: string;
  publicPriceRange: string;
  regularPriceCents: number;
  priceSources: readonly ProductReferenceSource[];
};

export const HOLIDAY_DISCOUNT_PERCENT = 50;

export function getHolidayPriceCents(regularPriceCents: number): number {
  return Math.round(regularPriceCents * (100 - HOLIDAY_DISCOUNT_PERCENT) / 100);
}

/**
 * Preços regulares confirmados pelo proprietário em dezembro de 2026. Esta
 * fonte é separada do catálogo transacional e nunca habilita vendas sozinha.
 */
export const productReferences: Record<ProductId, ProductReference> = {
  toy: {
    candidateName: "Kit de blocos de montar — caixa com 100 peças (modelo a confirmar)",
    details: "A foto enviada mostra uma caixa de blocos de montar com indicação de 100 peças. Confirme marca, conteúdo, faixa etária, SKU e disponibilidade do item exato antes de vender.",
    imageUrl: "/images/gift-references/blocks-new.webp",
    imageAlt: "Peças coloridas de montar com indicação “100” — nova foto enviada pelo proprietário",
    imageSourceUrl: "/images/gift-references/blocks-new.webp",
    imageLicenseNote: "Foto enviada pelo proprietário nesta conversa. A origem/licença original não foi informada; os direitos comerciais para venda ainda precisam ser confirmados.",
    publicPriceRange: "R$ 26,98–R$ 39,99 em terceiros; referências de kits de 56/77 peças, não confirmam o SKU fotografado; sem frete.",
    regularPriceCents: 3999,
    priceSources: [
      { seller: "Casa & Vídeo — Play&Fun, 56 peças", priceCents: 2698, url: "https://www.casaevideo.com.br/blocos-de-montar-box-com-56-pecas-cv244167-playefun/p" },
      { seller: "Casa & Vídeo — Samba Toys Tchuco 0244, 77 peças", priceCents: 3999, url: "https://www.casaevideo.com.br/blocos-de-montar-77-pecas-samba-toys-tchuco-0244/p" },
    ],
  },
  accessories: {
    candidateName: "Carteira marrom dobrável com porta-cartões — material e modelo a confirmar",
    details: "A foto enviada mostra uma carteira marrom dobrável com visor e espaços para cartões. Material, marca, medidas, SKU e disponibilidade do item exato precisam ser confirmados pela loja.",
    imageUrl: "/images/gift-references/accessories-wallet-new.webp",
    imageAlt: "Carteira marrom fechada, segurada na mão — nova foto enviada pelo proprietário",
    imageSourceUrl: "/images/gift-references/accessories-wallet-new.webp",
    imageLicenseNote: "Foto enviada pelo proprietário nesta conversa. A origem/licença original não foi informada; os direitos comerciais para venda ainda precisam ser confirmados.",
    publicPriceRange: "R$ 179,00 em página de outra carteira; não confirma o modelo fotografado nem frete.",
    regularPriceCents: 17900,
    priceSources: [
      { seller: "WJ Store — carteira feminina de couro com porta-cartões", priceCents: 17900, url: "https://wjstore.com.br/carteira-feminina-couro-com-porta-cartoes-1365730909/p" },
    ],
  },
  boardgame: {
    candidateName: "Dixit — edição e conteúdo a confirmar",
    details: "A foto enviada mostra a caixa Dixit, tabuleiro e cartas. Confirme edição, idioma, quantidade de peças, SKU e disponibilidade do produto exato antes de vender.",
    imageUrl: "/images/gift-references/board-game-new.webp",
    imageAlt: "Caixa do jogo de tabuleiro Dixit — nova foto enviada pelo proprietário; edição a confirmar",
    imageSourceUrl: "/images/gift-references/board-game-new.webp",
    imageLicenseNote: "Foto enviada pelo proprietário nesta conversa. A origem/licença original não foi informada; os direitos comerciais para venda ainda precisam ser confirmados.",
    publicPriceRange: "R$ 149,90–R$ 314,99 em terceiros; edições/SKUs e frete a confirmar.",
    regularPriceCents: 17990,
    priceSources: [
      { seller: "Bravo Jogos — Dixit", priceCents: 14990, url: "https://bravojogos.com.br/jogos-de-tabuleiro-e-cardgames/cardgames-dixit-8-jogadores" },
      { seller: "Magazine Luiza — listagem de busca por Dixit", priceCents: 31499, url: "https://www.magazineluiza.com.br/busca/jogo+dixit/" },
    ],
  },
  phone: {
    candidateName: "Samsung Galaxy A16 5G — armazenamento, RAM e cor a confirmar",
    details: "A foto enviada identifica um Galaxy A16 5G, mas não confirma armazenamento, RAM, cor ou SKU. Confira as especificações e a disponibilidade do aparelho exato com o fornecedor.",
    imageUrl: "/images/gift-references/smartphone.webp",
    imageAlt: "Vistas frontal e traseira do Samsung Galaxy A16 5G em várias cores — foto enviada pelo proprietário",
    imageSourceUrl: "/images/gift-references/smartphone.webp",
    imageLicenseNote: "Foto enviada pelo proprietário nesta conversa. A origem/licença original não foi informada; os direitos comerciais para venda ainda precisam ser confirmados.",
    publicPriceRange: "R$ 896,16–R$ 1.099,00, em terceiros; sem frete confirmado.",
    regularPriceCents: 99900,
    priceSources: [
      { seller: "Americanas — vendido por Magazine Luiza", priceCents: 89616, url: "https://www.americanas.com.br/smartphone-samsung-galaxy-a16-128gb-preto-4gb-ram-67--fhd--cam-tripla-de-ate-50mp---selfie-13mp-bateria-5000mah-8297039/p" },
      { seller: "Casas Bahia — Galaxy A16", priceCents: 109900, url: "https://www.casasbahia.com.br/smartphone-samsung-galaxy-a16-cinza-128gb-4gb-ram-camera-de-ate-50mp-tela-6-7-nfc-ip54-bateria-5000-mah-e-processador-helio-g99/p/55068267" },
    ],
  },
  headphones: {
    candidateName: "JBL Tune 520BT — fone Bluetooth, preto",
    details: "A página do fabricante descreve headphone Bluetooth 5.3, dobrável, com autonomia anunciada de até 57 horas e JBL Pure Bass. Características, cor e SKU precisam ser conferidos com o fornecedor da loja.",
    imageUrl: "/images/gift-references/headphones-new.webp",
    imageAlt: "Headphone JBL azul — nova foto enviada pelo proprietário; modelo exato a confirmar",
    imageSourceUrl: "/images/gift-references/headphones-new.webp",
    imageLicenseNote: "Foto enviada pelo proprietário nesta conversa. A origem/licença original não foi informada; os direitos comerciais para venda ainda precisam ser confirmados.",
    publicPriceRange: "R$ 214,90–R$ 339,00, em terceiros; sem frete confirmado.",
    regularPriceCents: 25900,
    priceSources: [
      { seller: "Amazon Brasil — JBL Tune 520BT", priceCents: 24225, url: "https://www.amazon.com.br/Ouvido-Headphone-Bluetooth-JBL-520BT/dp/B0CB52H8QF" },
      { seller: "Magazine Luiza — anúncio branco", priceCents: 21490, url: "https://www.magazineluiza.com.br/fone-de-ouvido-jbl-tune-520bt-bluetooth-branco/p/hk601abe7b/ea/fobt/?seller_id=efacini" },
      { seller: "JBL Brasil — página oficial", priceCents: 33900, url: "https://www.jbl.com.br/TUNE520BT.html" },
    ],
  },
  smartwatch: {
    candidateName: "Smartwatch quadrado — marca e modelo a confirmar",
    details: "A foto enviada mostra um relógio inteligente quadrado, mas não permite confirmar que seja o Redmi Watch 5 Lite. Confirme fabricante, modelo, especificações, SKU e disponibilidade. As referências de preço abaixo são especificamente do Redmi Watch 5 Lite.",
    imageUrl: "/images/gift-references/smartwatch.webp",
    imageAlt: "Dois smartwatches quadrados em pulseiras clara e preta — foto enviada pelo proprietário; modelo não confirmado",
    imageSourceUrl: "/images/gift-references/smartwatch.webp",
    imageLicenseNote: "Foto enviada pelo proprietário nesta conversa. A origem/licença original não foi informada; os direitos comerciais para venda ainda precisam ser confirmados.",
    publicPriceRange: "R$ 376,00–R$ 449,90 em terceiros para o Redmi Watch 5 Lite; a foto não confirma esse modelo nem o frete.",
    regularPriceCents: 41990,
    priceSources: [
      { seller: "Mercado Livre — Redmi Watch 5 Lite", priceCents: 37600, url: "https://www.mercadolivre.com.br/smartwatch-xiaomi-redmi-watch-5-lite-196-preto/p/MLB42520227" },
      { seller: "KaBuM — Redmi Watch 5 Lite", priceCents: 44990, url: "https://www.kabum.com.br/produto/641264/smartwatch-redmi-watch-5-lite-gps-tela-amoled-1-96-150-modos-esportivos-m2352w1-preto" },
    ],
  },
  toolkit: {
    candidateName: "Kit Sparta com maleta — referência de conjunto com 129 peças",
    details: "A foto enviada mostra uma maleta Sparta identificada como conjunto de 129 peças. Confirme a lista de conteúdo, referência/SKU e disponibilidade da unidade exata antes de vender.",
    imageUrl: "/images/gift-references/toolkit.webp",
    imageAlt: "Maleta aberta de ferramentas Sparta com indicação de 129 peças — foto enviada pelo proprietário",
    imageSourceUrl: "/images/gift-references/toolkit.webp",
    imageLicenseNote: "Foto enviada pelo proprietário nesta conversa. A origem/licença original não foi informada; os direitos comerciais para venda ainda precisam ser confirmados.",
    publicPriceRange: "R$ 67,15–R$ 109,90, em terceiros; sem frete confirmado.",
    regularPriceCents: 11990,
    priceSources: [
      { seller: "Amazon Brasil — Sparta 13564", priceCents: 6715, url: "https://www.amazon.com.br/Maleta-Ferramentas-Sparta-Kit-13564/dp/B076N2S8FV" },
      { seller: "Leroy Merlin — Sparta 129 peças", priceCents: 10990, url: "https://www.leroymerlin.com.br/kit-de-ferramentas-sparta-aco-carbono-com-maleta-129-pecas_89954333" },
    ],
  },
  knives: {
    candidateName: "Tramontina Plenus — jogo de facas com 7 peças, preto",
    details: "A foto enviada mostra embalagem Tramontina Plenus para jogo de facas com 7 peças. Confirme conteúdo, referência/SKU e disponibilidade da unidade exata antes de vender.",
    imageUrl: "/images/gift-references/knives.webp",
    imageAlt: "Embalagem Tramontina Plenus com jogo de facas de 7 peças — foto enviada pelo proprietário",
    imageSourceUrl: "/images/gift-references/knives.webp",
    imageLicenseNote: "Foto enviada pelo proprietário nesta conversa. A origem/licença original não foi informada; os direitos comerciais para venda ainda precisam ser confirmados.",
    publicPriceRange: "R$ 62,50–R$ 86,35, em terceiros; sem frete confirmado.",
    regularPriceCents: 8635,
    priceSources: [
      { seller: "Mercado Livre — Plenus 7 peças", priceCents: 6250, url: "https://www.mercadolivre.com.br/jogo-de-facas-tramontina-plenus-7-pecas-preto-23498066/p/MLB27410772" },
      { seller: "Tramontina — referência 23498066, valor Pix", priceCents: 8635, url: "https://www.tramontina.com.br/jogo-de-facas-tramontina-plenus-com-laminas-em-aco-inox-e-cabos-de-polipropileno-preto-07-pecas/23498066.html" },
    ],
  },
  cookware: {
    candidateName: "Jogo de panelas — marca, modelo e quantidade a confirmar",
    details: "A foto enviada mostra panelas, frigideiras e assadeiras, mas não confirma a marca, o modelo ou a quantidade. As referências de preço abaixo são do Tramontina Turim de 10 peças e não identificam o conjunto fotografado.",
    imageUrl: "/images/gift-references/cookware-new.webp",
    imageAlt: "Conjunto de panelas e frigideiras pretas — nova foto enviada pelo proprietário; marca e modelo a confirmar",
    imageSourceUrl: "/images/gift-references/cookware-new.webp",
    imageLicenseNote: "Foto enviada pelo proprietário nesta conversa. A origem/licença original não foi informada; os direitos comerciais para venda ainda precisam ser confirmados.",
    publicPriceRange: "R$ 366,00–R$ 672,00 em terceiros para Tramontina Turim de 10 peças; não confirma o SKU fotografado nem o frete.",
    regularPriceCents: 52000,
    priceSources: [
      { seller: "Amazon Brasil — Turim preto, 10 peças", priceCents: 36600, url: "https://www.amazon.com.br/Tramontina-Alum%C3%ADnio-Revestimento-Antiaderente-Starflon/dp/B0CDR1SKHR" },
      { seller: "Tramontina — Turim vermelho, 10 peças, preço Pix", priceCents: 63840, url: "https://www.tramontina.com.br/jogo-de-panelas-tramontina-turim-em-aluminio-com-revestimento-interno-e-externo-em-antiaderente-starflon-max-vermelho-10-pecas/20297964.html" },
    ],
  },
};
