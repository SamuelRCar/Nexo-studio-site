import type Lenis from "lenis";

// Instância única da rolagem suave, para que outros componentes (vitrine, âncoras) possam usá-la.
let instancia: Lenis | null = null;

export const setLenis = (l: Lenis | null) => {
  instancia = l;
};
export const getLenis = () => instancia;
