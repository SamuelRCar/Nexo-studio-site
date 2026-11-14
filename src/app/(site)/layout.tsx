import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { BarraWhatsapp } from "@/components/site/BarraWhatsapp";
import { MotionRoot } from "@/components/site/MotionRoot";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { RevealObserver } from "@/components/site/RevealObserver";
import { ScrollProgress } from "@/components/site/ScrollProgress";
import { Preloader } from "@/components/site/Preloader";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionRoot>
      <Preloader />
      <ScrollProgress />
      <SmoothScroll />
      <RevealObserver />
      <Nav />
      <main id="conteudo">{children}</main>
      <Footer />
      <BarraWhatsapp />
    </MotionRoot>
  );
}
