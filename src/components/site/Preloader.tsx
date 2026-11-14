import { LOGO_CELLS } from "@/components/brand/Logo";
import { PreloaderEnd } from "./PreloaderEnd";

/*
  Tela de carregamento: as 4 células da logo 2×2 entram em sequência (N, E, X e por último o O em cobalto),
  o contador sobe até 100% e a tela abre para cima. Roda uma vez por sessão.

  Linha do tempo (CSS puro, ver globals.css):
    80ms    N entra do canto superior esquerdo
    190ms   E entra do canto superior direito
    300ms   X entra do canto inferior esquerdo
    520ms   O (cobalto) encaixa com um pequeno impacto
    80–1080 contador e barra até 100%
    1100ms  a tela sobe (650ms) e o hero entra junto, com 1250ms de atraso

  O overlay só aparece se o script do <body> marcar <html class="pre-run">. Sem JavaScript, ou com movimento
  reduzido, ou numa segunda visita da sessão, ele nem é exibido. O texto do site continua no HTML o tempo todo.
*/
export function Preloader() {
  return (
    <>
      <div id="preloader" aria-hidden="true">
        <svg viewBox="0 0 100 100" className="pre-logo" role="presentation">
          {LOGO_CELLS.map((d, i) => (
            <path
              key={i}
              d={d}
              fillRule="evenodd"
              fill={i === 3 ? "#2F5FE3" : "#F2F5FA"}
              className={`pre-cell pre-cell-${i}`}
            />
          ))}
        </svg>
        <div className="pre-count" />
        <div className="pre-bar" />
      </div>
      <PreloaderEnd />
    </>
  );
}
