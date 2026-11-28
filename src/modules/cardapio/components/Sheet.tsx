import { useEffect } from "react";
import type { ReactNode } from "react";

/** Painel: sobe da base no celular, centralizado no computador. Fecha com Esc ou toque no fundo. */
export function Sheet({
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="cdc-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={"cdc-sheet" + (wide ? " cdc-sheet-wide" : "")} role="dialog" aria-modal="true" aria-label={title}>
        <header className="cdc-sheet-head">
          <h2>{title}</h2>
          <button type="button" className="cdc-icon-btn" aria-label="Fechar" onClick={onClose}>
            ✕
          </button>
        </header>
        <div className="cdc-sheet-body">{children}</div>
        {footer && <footer className="cdc-sheet-foot">{footer}</footer>}
      </div>
    </div>
  );
}
