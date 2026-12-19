import { Gift } from "lucide-react";

const BRAND_MARK_SRC = "/images/brand-mark.webp";

export default function BrandMark({ size = "regular" }: { size?: "regular" | "small" }) {
  return (
    <span
      className={`brand-mark brand-mark-image${size === "small" ? " brand-mark-image-small" : ""}`}
      aria-hidden="true"
    >
      <img
        src={BRAND_MARK_SRC}
        alt=""
        onError={event => event.currentTarget.parentElement?.classList.add("brand-mark-image-fallback")}
      />
      <Gift className="brand-mark-fallback" size={size === "small" ? 18 : 22} strokeWidth={1.8} />
    </span>
  );
}
