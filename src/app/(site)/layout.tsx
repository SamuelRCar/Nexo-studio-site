import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { BarraWhatsapp } from "@/components/site/BarraWhatsapp";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav />
      <main id="conteudo">{children}</main>
      <Footer />
      <BarraWhatsapp />
    </>
  );
}
