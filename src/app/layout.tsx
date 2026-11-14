import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "NEXO · Criação de sites e sistemas para pequenas empresas",
    template: "%s · NEXO",
  },
  description: site.description,
  applicationName: "NEXO",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#F2F5FA",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Roda antes da primeira pintura: marca <html> com "js" e decide se a tela de carregamento aparece.
// pre-run  = primeira visita da sessão e sem movimento reduzido (overlay + atraso do hero)
// pre-skip = segunda visita, movimento reduzido ou sessionStorage indisponível
// Sem JavaScript nenhuma das classes existe e o overlay nunca é exibido.
const ABERTURA = `(function(d){var c=d.documentElement.classList;c.add("js");try{if(sessionStorage.getItem("nx-pre")||matchMedia("(prefers-reduced-motion: reduce)").matches){c.add("pre-skip")}else{c.add("pre-run")}}catch(e){c.add("pre-skip")}})(document)`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: o script acima altera as classes de <html> antes da hidratação
    <html lang="pt-BR" className={`${archivo.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: ABERTURA }} />
        {children}
      </body>
    </html>
  );
}
