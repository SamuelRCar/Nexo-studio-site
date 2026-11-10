import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { site, whatsappLink } from "@/lib/site";

export function Footer() {
  return (
    <footer className="bg-ink pb-28 pt-16 text-paper md:pb-12">
      <div className="wrap">
        <div className="grid grid-cols-12 gap-x-6 gap-y-10 border-t border-graphite pt-10">
          <div className="col-span-12 md:col-span-5">
            <Logo size={34} inverted />
            <p className="mt-6 max-w-[360px] leading-relaxed text-[#c9d1de]">
              Sites, sistemas sob medida e identidade visual para pequenas empresas.
            </p>
          </div>
          <div className="col-span-6 md:col-span-3">
            <p className="font-mono text-[13px] text-[#a9b3c4]">Contato</p>
            <ul className="mt-4 space-y-2">
              <li>
                <a href={whatsappLink()} target="_blank" rel="noopener" className="link-draw">
                  WhatsApp {site.whatsappLabel}
                </a>
              </li>
              <li className="text-[#c9d1de]">
                {site.city}, {site.state}
              </li>
            </ul>
          </div>
          <div className="col-span-6 md:col-span-4">
            <p className="font-mono text-[13px] text-[#a9b3c4]">Site</p>
            <ul className="mt-4 space-y-2">
              <li><Link href="/#servicos" className="link-draw">Serviços</Link></li>
              <li><Link href="/portfolio" className="link-draw">Portfólio</Link></li>
              <li><Link href="/#pacotes" className="link-draw">Pacotes</Link></li>
              <li><Link href="/privacidade" className="link-draw">Privacidade</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-14 flex flex-col justify-between gap-3 border-t border-graphite pt-6 font-mono text-[13px] text-[#a9b3c4] md:flex-row">
          <p>NEXO · {new Date().getFullYear()}</p>
          <Link href="/entrar" className="link-draw">Área da equipe</Link>
        </div>
      </div>
    </footer>
  );
}
