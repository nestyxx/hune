import { useLayoutEffect, useRef } from "react";

const MARGE = 8;

/**
 * Garde un menu flottant entièrement dans la fenêtre : s'il dépasse à droite, en bas, à gauche ou en haut, il est décalé
 * (par `transform`, sans toucher à sa position d'origine). À poser sur l'élément du menu ; `deps` : ce qui le déplace ou
 * change sa taille (coordonnées du clic, contenu).
 */
export function useMenuVisible<T extends HTMLElement>(deps: readonly unknown[] = []) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = "";
    const r = el.getBoundingClientRect();
    const largeur = document.documentElement.clientWidth;
    const hauteur = document.documentElement.clientHeight;
    let dx = 0;
    let dy = 0;
    if (r.right > largeur - MARGE) dx = largeur - MARGE - r.right;
    if (r.left + dx < MARGE) dx = MARGE - r.left;
    if (r.bottom > hauteur - MARGE) dy = hauteur - MARGE - r.bottom;
    if (r.top + dy < MARGE) dy = MARGE - r.top;
    if (dx || dy) el.style.transform = `translate(${Math.round(dx)}px, ${Math.round(dy)}px)`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/** `div` de menu flottant qui reste dans la fenêtre (voir `useMenuVisible`) ; se recale à chaque rendu. */
export function MenuFlottant({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  const ref = useMenuVisible<HTMLDivElement>([children]);
  return (
    <div ref={ref} {...props}>
      {children}
    </div>
  );
}
