import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Check, Copy, LoaderCircle, X } from "lucide-react";
import type { GiftProduct } from "@/lib/product";

type CheckoutForm = {
  name: string;
  email: string;
  phone: string;
  postalCode: string;
  street: string;
  number: string;
  neighborhood: string;
  complement: string;
  city: string;
  state: string;
};

type PixCharge = {
  orderId: string;
  status: "pending" | "paid" | "expired";
  amountCents: number;
  expiresAt: string | null;
  pixCode?: string | null;
};

const emptyForm: CheckoutForm = {
  name: "",
  email: "",
  phone: "",
  postalCode: "",
  street: "",
  number: "",
  neighborhood: "",
  complement: "",
  city: "",
  state: "",
};

function money(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function getIdempotencyKey(ref: { current: string | null }): string {
  if (ref.current) return ref.current;
  ref.current = window.crypto.randomUUID();
  return ref.current;
}

function clearIdempotencyKey(ref: { current: string | null }): void {
  ref.current = null;
}

export default function CheckoutModal({
  product,
  onClose,
}: {
  product: GiftProduct;
  onClose: () => void;
}) {
  const [availability, setAvailability] = useState<"checking" | "ready" | "unavailable">("checking");
  const [form, setForm] = useState<CheckoutForm>(emptyForm);
  const [charge, setCharge] = useState<PixCharge | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<"pending" | "paid" | "expired">("pending");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const idempotencyKey = useRef<string | null>(null);
  const totalCents = (product.priceCents ?? 0) + (product.shippingCents ?? 0);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/checkout/availability?productId=${encodeURIComponent(product.id)}`, {
      cache: "no-store",
    })
      .then(async response => {
        if (!response.ok) throw new Error("availability unavailable");
        return (await response.json()) as { available?: boolean };
      })
      .then(result => {
        if (!cancelled) setAvailability(result.available ? "ready" : "unavailable");
      })
      .catch(() => {
        if (!cancelled) setAvailability("unavailable");
      });
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  useEffect(() => {
    if (!charge || charge.status !== "pending") return;
    let cancelled = false;
    const checkStatus = async () => {
      try {
        const response = await fetch(
          `/api/checkout/orders/${encodeURIComponent(charge.orderId)}`,
          { cache: "no-store" },
        );
        if (!response.ok) return;
        const result = (await response.json()) as { status?: string };
        if (cancelled || (result.status !== "paid" && result.status !== "expired")) return;
        setPaymentStatus(result.status);
        if (result.status === "paid") clearIdempotencyKey(idempotencyKey);
      } catch {
        // Uma falha temporária de consulta não muda o estado do pedido.
      }
    };
    void checkStatus();
    const timer = window.setInterval(() => void checkStatus(), 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [charge, product.id]);

  const updateField = (event: ChangeEvent<HTMLInputElement>) => {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setLoading(true);
    const key = getIdempotencyKey(idempotencyKey);
    try {
      const response = await fetch("/api/checkout/charges", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": key,
        },
        body: JSON.stringify({
          productId: product.id,
          customer: {
            name: form.name,
            email: form.email,
            phone: form.phone,
          },
          shippingAddress: {
            postalCode: form.postalCode,
            street: form.street,
            number: form.number,
            neighborhood: form.neighborhood,
            complement: form.complement,
            city: form.city,
            state: form.state,
          },
        }),
      });
      const result = (await response.json()) as PixCharge & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível gerar o Pix.");
      setCharge(result);
      setPaymentStatus(result.status);
      setCopied(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível concluir o pedido agora.",
      );
    } finally {
      setLoading(false);
    }
  };

  const copyPixCode = async () => {
    if (!charge?.pixCode) return;
    try {
      await navigator.clipboard.writeText(charge.pixCode);
      setCopied(true);
    } catch {
      setErrorMessage("Não foi possível copiar automaticamente. Selecione e copie o código Pix.");
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="purchase-modal checkout-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
      >
        <button className="modal-close" aria-label="Fechar checkout" onClick={onClose}>
          <X size={19} />
        </button>
        <p className="result-eyebrow">COMPRA DIRETA NA LOJA</p>
        <h2 id="checkout-title">{product.productName ?? product.shortName}</h2>

        {availability === "checking" && (
          <div className="checkout-state-message" role="status">
            <LoaderCircle className="checkout-spinner" size={20} />
            Verificando se o Pix está habilitado para este produto…
          </div>
        )}

        {availability === "unavailable" && !charge && (
          <div className="checkout-unavailable" role="status">
            <span className="checkout-state-icon"><Check size={17} /></span>
            <p>
              A compra por Pix ainda não está ativa para esta oferta. A loja precisa
              cadastrar o produto real, foto, preço e frete e concluir as configurações
              de pagamento e entrega. Nenhuma cobrança será criada agora.
            </p>
          </div>
        )}

        {availability === "ready" && !charge && (
          <>
            <div className="checkout-total-box">
              <span>Produto + frete cadastrado</span>
              <strong>{money(totalCents)}</strong>
              <small>Pagamento por Pix, sem sair deste site.</small>
            </div>
            <form className="checkout-form" onSubmit={submitOrder}>
              <div className="checkout-form-grid">
                <label className="checkout-field checkout-field-wide">
                  Nome completo
                  <input name="name" autoComplete="name" required maxLength={120} value={form.name} onChange={updateField} />
                </label>
                <label className="checkout-field">
                  E-mail
                  <input name="email" type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={updateField} />
                </label>
                <label className="checkout-field">
                  Telefone (opcional)
                  <input name="phone" type="tel" autoComplete="tel" maxLength={24} value={form.phone} onChange={updateField} />
                </label>
                <p className="checkout-section-title checkout-field-wide">Endereço de entrega</p>
                <label className="checkout-field">
                  CEP
                  <input name="postalCode" autoComplete="postal-code" inputMode="numeric" required maxLength={9} value={form.postalCode} onChange={updateField} />
                </label>
                <label className="checkout-field checkout-field-wide">
                  Rua / avenida
                  <input name="street" autoComplete="address-line1" required maxLength={150} value={form.street} onChange={updateField} />
                </label>
                <label className="checkout-field">
                  Número
                  <input name="number" required maxLength={30} value={form.number} onChange={updateField} />
                </label>
                <label className="checkout-field">
                  Bairro
                  <input name="neighborhood" autoComplete="address-level3" required maxLength={100} value={form.neighborhood} onChange={updateField} />
                </label>
                <label className="checkout-field">
                  Complemento (opcional)
                  <input name="complement" autoComplete="address-line2" maxLength={100} value={form.complement} onChange={updateField} />
                </label>
                <label className="checkout-field">
                  Cidade
                  <input name="city" autoComplete="address-level2" required maxLength={100} value={form.city} onChange={updateField} />
                </label>
                <label className="checkout-field checkout-state-field">
                  UF
                  <input name="state" autoComplete="address-level1" required minLength={2} maxLength={2} value={form.state} onChange={updateField} />
                </label>
              </div>
              <p className="checkout-form-note">
                Os dados informados serão usados para registrar o pedido, processar o Pix
                e providenciar a entrega. A política de privacidade da loja deve estar
                publicada antes de ativar vendas.
              </p>
              {errorMessage && <p className="checkout-error" role="alert">{errorMessage}</p>}
              <button className="primary-button checkout-submit" type="submit" disabled={loading}>
                {loading ? <><LoaderCircle className="checkout-spinner" size={17} /> Gerando Pix…</> : <>Gerar Pix <Check size={17} /> </>}
              </button>
            </form>
          </>
        )}

        {charge && (
          <div className="pix-payment-panel" aria-live="polite">
            {paymentStatus === "paid" ? (
              <div className="checkout-paid-state">
                <span className="checkout-state-icon"><Check size={18} /></span>
                <h3>Pagamento confirmado</h3>
                <p>Pedido {charge.orderId}. A confirmação foi registrada pela BearPay.</p>
              </div>
            ) : paymentStatus === "expired" ? (
              <div className="checkout-unavailable">
                <h3>Este Pix venceu</h3>
                <p>Feche esta janela e recomece o checkout para gerar um novo código.</p>
              </div>
            ) : (
              <>
                <div className="checkout-total-box">
                  <span>Total a pagar</span>
                  <strong>{money(charge.amountCents)}</strong>
                  <small>Abra o app do seu banco e escolha Pix copia e cola.</small>
                </div>
                {charge.pixCode ? (
                  <>
                    <label className="checkout-field pix-code-label">
                      Código Pix copia e cola
                      <textarea className="pix-code-textarea" readOnly value={charge.pixCode} rows={4} />
                    </label>
                    <button className="primary-button checkout-submit" type="button" onClick={copyPixCode}>
                      {copied ? "Código copiado" : "Copiar código Pix"}
                      {copied ? <Check size={17} /> : <Copy size={17} />}
                    </button>
                  </>
                ) : (
                  <p className="checkout-state-message">Aguardando confirmação do pagamento…</p>
                )}
                <p className="checkout-order-note">
                  Pedido {charge.orderId} · Status: aguardando pagamento
                  {charge.expiresAt ? ` · Expira ${new Date(charge.expiresAt).toLocaleString("pt-BR")}` : ""}
                </p>
              </>
            )}
            {errorMessage && <p className="checkout-error" role="alert">{errorMessage}</p>}
          </div>
        )}

        <button className="checkout-close-link" type="button" onClick={onClose}>
          Fechar
        </button>
      </div>
    </div>
  );
}
