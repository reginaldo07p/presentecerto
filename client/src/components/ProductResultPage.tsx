import { useState } from "react";
import {
  ArrowLeft,
  Check,
  Gift,
  ShoppingBag,
} from "lucide-react";
import BrandMark from "@/components/BrandMark";
import type { GiftProduct } from "@/lib/product";
import CheckoutModal from "@/components/CheckoutModal";
import { isGiftProductSaleReady } from "@shared/catalog";
import {
  getHolidayPriceCents,
  HOLIDAY_DISCOUNT_PERCENT,
} from "@shared/product-references";

interface ProductResultPageProps {
  product: GiftProduct;
  onRestart: () => void;
}

function formatPrice(priceCents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(priceCents / 100);
}

export default function ProductResultPage({
  product,
  onRestart,
}: ProductResultPageProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const ProductIcon = product.icon;
  const saleReady = isGiftProductSaleReady(product);
  const reference = product.reference;
  const imageUrl = saleReady ? product.imageUrl : reference?.imageUrl ?? null;
  const productTitle = saleReady
    ? product.productName ?? product.shortName
    : product.shortName;
  const imageAlt = saleReady
    ? product.productName ?? product.shortName
    : product.shortName;

  return (
    <main className="product-result-page">
      <header className="result-page-header">
        <a className="brand" href="/" aria-label="Presente Certo — início">
          <BrandMark />
          <span className="brand-name">
            presente<span>certo</span>
            <small>ESCOLHIDO COM CARINHO</small>
          </span>
        </a>
        <button className="result-back-link" onClick={onRestart}>
          <ArrowLeft size={15} /> Refazer quiz
        </button>
      </header>

      <section className="single-product-result" aria-live="polite">
        <div className="single-result-overline">
          <span className="eyebrow-line" /> PRESENTE ESCOLHIDO PARA VOCÊ
        </div>
        <div className="single-product-layout">
          <div className={`single-product-photo ${product.tone}`}>
            {imageUrl && !imageFailed ? (
              <img
                src={imageUrl}
                alt={imageAlt}
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div className="photo-pending">
                <ProductIcon size={72} strokeWidth={1.2} />
                <span>Imagem do produto em preparação</span>
              </div>
            )}
            {!imageUrl && (
              <span className="photo-pending-note">
                Imagem em breve
              </span>
            )}
          </div>

          <div className="single-product-info">
            <span className="product-result-badge">
              <Check size={13} /> RESULTADO DO SEU QUIZ
            </span>
            <p className="single-product-category">{product.name}</p>
            <h1>{productTitle}</h1>
            <p className="single-product-tagline">{product.tagline}</p>

            {saleReady && product.priceCents !== null ? (
              <div className="single-product-price">
                <span>Preço da loja</span>
                <strong>{formatPrice(product.priceCents)}</strong>
              </div>
            ) : reference ? (
              <div className="reference-pricing">
                <span className="reference-price-label">OFERTA DE NATAL — {HOLIDAY_DISCOUNT_PERCENT}% DE DESCONTO</span>
                <p className="holiday-price-before">De <s>{formatPrice(reference.regularPriceCents)}</s></p>
                <strong>{formatPrice(getHolidayPriceCents(reference.regularPriceCents))}</strong>
                <p>
                  Desconto aplicado sobre o preço regular informado pela loja.
                </p>
              </div>
            ) : (
              <div className="single-product-price">
                <span className="price-pending">Preço a confirmar pela loja</span>
              </div>
            )}

            <div className="product-information-block">
              <h2>Escolhido para surpreender</h2>
              <p>{product.tagline}. Uma ideia que combina com as respostas do quiz.</p>
            </div>

            <button
              className="primary-button buy-now-button"
              disabled={!saleReady}
              onClick={() => saleReady && setShowCheckout(true)}
            >
              {saleReady ? "Comprar agora" : "Compra em preparação"} <ShoppingBag size={17} />
            </button>
            {!saleReady && (
              <p className="checkout-pending-note">
                Estamos preparando a compra deste presente. Volte em breve.
              </p>
            )}
            <button className="result-restart-button" onClick={onRestart}>
              <ArrowLeft size={14} /> Voltar ao quiz
            </button>
          </div>
        </div>
        <div className="single-result-footnote">
          <Gift size={15} /> Uma recomendação feita com carinho a partir das suas respostas.
        </div>
      </section>

      <footer className="result-page-footer">
        <span>
          presente<span>certo</span>
        </span>
        <span>Escolher bem é uma forma de dizer: eu conheço você.</span>
      </footer>

      {showCheckout && saleReady && (
        <CheckoutModal product={product} onClose={() => setShowCheckout(false)} />
      )}
    </main>
  );
}
