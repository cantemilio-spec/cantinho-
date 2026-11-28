import { useState } from "react";

/** Ilustração discreta usada quando o produto ainda não tem foto. O administrador pode trocar depois. */
export function PlaceholderArt({ label }: { label?: string }) {
  return (
    <div className="cdc-ph" role="img" aria-label={label ? `Imagem ilustrativa de ${label}` : "Imagem ilustrativa"}>
      <svg viewBox="0 0 120 90" aria-hidden="true">
        <ellipse cx="60" cy="68" rx="40" ry="9" fill="currentColor" opacity=".18" />
        <path d="M34 40h44v14a22 22 0 0 1-22 22h0a22 22 0 0 1-22-22z" fill="currentColor" opacity=".85" />
        <path d="M78 45h6a8 8 0 0 1 0 16h-8" fill="none" stroke="currentColor" strokeWidth="4" opacity=".85" />
        <path d="M46 32c-4-5 4-8 0-13M58 32c-4-5 4-8 0-13M70 32c-4-5 4-8 0-13" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".55" />
      </svg>
      <span>Imagem ilustrativa</span>
    </div>
  );
}

export function ProductImage({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <PlaceholderArt label={name} />;
  return <img className="cdc-img" src={src} alt={name} loading="lazy" onError={() => setFailed(true)} />;
}

/** Divisor com grão de café — elemento gráfico discreto da identidade. */
export function BeanDivider() {
  return (
    <div className="cdc-divider" aria-hidden="true">
      <span />
      <svg viewBox="0 0 24 24" width="18" height="18">
        <ellipse cx="12" cy="12" rx="6" ry="9.5" transform="rotate(35 12 12)" fill="currentColor" />
        <path d="M8.5 5.5c4 2 3 5-1 7s-1 5 3 7" fill="none" stroke="var(--cdc-bg)" strokeWidth="1.4" transform="translate(1 -.5)" />
      </svg>
      <span />
    </div>
  );
}
