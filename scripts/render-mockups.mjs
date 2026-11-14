// Gera as imagens dos exemplos: mockups/<slug>/index.html -> public/exemplos/<slug>-{desktop,mobile}.webp
// Cada imagem é a PÁGINA INTEIRA (de cima até o rodapé), para a vitrine rolar por dentro dela.
// Uso: npm run mockups [slug ...]       (usa Edge/Chrome instalado; ou defina CHROME_PATH)
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const raiz = resolve(import.meta.dirname, "..");
const origem = join(raiz, "mockups");
const destino = join(raiz, "public", "exemplos");

const candidatos = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];
const navegador = candidatos.find((c) => c && existsSync(c));
if (!navegador) throw new Error("Chrome ou Edge não encontrado. Defina CHROME_PATH.");

const formatos = [
  { nome: "desktop", largura: 1440, altura: 900, escala: 1, mobile: false, saida: 1440, qualidade: 76 },
  { nome: "mobile", largura: 390, altura: 844, escala: 2, mobile: true, saida: 585, qualidade: 72 },
];

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const porta = 9300 + Math.floor(Math.random() * 500);
const perfil = mkdtempSync(join(tmpdir(), "nexo-mock-"));

const proc = spawn(
  navegador,
  ["--headless=new", "--hide-scrollbars", "--no-first-run", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--disable-background-timer-throttling", `--remote-debugging-port=${porta}`, `--user-data-dir=${join(perfil, "p")}`, "about:blank"],
  { stdio: "ignore" },
);

async function abrirAba() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${porta}/json/list`);
      if (r.ok) {
        const paginas = (await r.json()).filter((t) => t.type === "page");
        if (paginas.length) return paginas[0];
      }
    } catch {
      /* ainda subindo */
    }
    await esperar(250);
  }
  throw new Error("Não consegui conectar ao navegador.");
}

function conectar(url) {
  return new Promise((resolver, rejeitar) => {
    const ws = new WebSocket(url);
    let seq = 0;
    const pendentes = new Map();
    const ouvintes = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && pendentes.has(m.id)) {
        const { ok, ko } = pendentes.get(m.id);
        pendentes.delete(m.id);
        m.error ? ko(new Error(m.error.message)) : ok(m.result);
      } else if (m.method) ouvintes.forEach((f) => f(m));
    };
    ws.onerror = rejeitar;
    ws.onopen = () =>
      resolver({
        enviar: (method, params = {}) =>
          new Promise((ok, ko) => {
            const id = ++seq;
            const t = setTimeout(() => {
              pendentes.delete(id);
              ko(new Error(`Tempo esgotado: ${method}`));
            }, 90_000);
            pendentes.set(id, {
              ok: (v) => { clearTimeout(t); ok(v); },
              ko: (e) => { clearTimeout(t); ko(e); },
            });
            ws.send(JSON.stringify({ id, method, params }));
          }),
        aoReceber: (f) => ouvintes.push(f),
        fechar: () => ws.close(),
      });
  });
}

const slugsPedidos = process.argv.slice(2);
const slugs = readdirSync(origem, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith("_") && (slugsPedidos.length === 0 || slugsPedidos.includes(d.name)))
  .map((d) => d.name);

mkdirSync(destino, { recursive: true });

// Tamanhos reais das imagens geradas: a vitrine usa para calcular quanto a página rola por dentro.
const arquivoTamanhos = join(raiz, "src", "content", "exemplos.generated.json");
const tamanhos = existsSync(arquivoTamanhos) ? JSON.parse(readFileSync(arquivoTamanhos, "utf8")) : {};

try {
  const aba = await abrirAba();
  const cdp = await conectar(aba.webSocketDebuggerUrl);
  await cdp.enviar("Page.enable");
  await cdp.enviar("Page.bringToFront");
  await cdp.enviar("Runtime.enable");

  for (const slug of slugs) {
    const url = pathToFileURL(join(origem, slug, "index.html")).href;
    for (const f of formatos) {
      await cdp.enviar("Emulation.setDeviceMetricsOverride", { width: f.largura, height: f.altura, deviceScaleFactor: f.escala, mobile: f.mobile });
      const carregou = new Promise((r) => cdp.aoReceber((m) => m.method === "Page.loadEventFired" && r()));
      await cdp.enviar("Page.navigate", { url });
      await carregou;
      // fontes e imagens prontas antes de medir
      await cdp.enviar("Runtime.evaluate", {
        expression: "Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))]).then(() => true)",
        awaitPromise: true,
      });
      await esperar(300);
      const { result } = await cdp.enviar("Runtime.evaluate", { expression: "Math.ceil(document.documentElement.scrollHeight)", returnByValue: true });
      const altura = result.value;
      // captura em fatias do tamanho da janela, rolando a página, e costura tudo (capturas muito altas travam o navegador)
      const fatias = [];
      for (let y = 0; y < altura; y += f.altura) {
        const yy = Math.min(y, Math.max(0, altura - f.altura));
        await cdp.enviar("Runtime.evaluate", { expression: `window.scrollTo(0, ${yy})` });
        await esperar(180);
        const { data } = await cdp.enviar("Page.captureScreenshot", { format: "png" });
        fatias.push({ input: Buffer.from(data, "base64"), left: 0, top: yy * f.escala });
      }
      const data = await sharp({ create: { width: f.largura * f.escala, height: altura * f.escala, channels: 3, background: "#ffffff" } })
        .composite(fatias)
        .png()
        .toBuffer();
      const out = join(destino, `${slug}-${f.nome}.webp`);
      const info = await sharp(data).resize({ width: f.saida }).webp({ quality: f.qualidade }).toFile(out);
      (tamanhos[slug] ??= {})[f.nome] = { w: info.width, h: info.height };
      console.log("ok", `${slug}-${f.nome}.webp`, `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
    }
  }
  cdp.fechar();

  // recorte leve da página mobile da churrascaria para o celular do hero (só o início, que é o que aparece ao rolar)
  const origemHero = join(destino, "brasa-e-sal-mobile.webp");
  if (existsSync(origemHero)) {
    const meta = await sharp(origemHero).metadata();
    const altura = Math.min(meta.height, (meta.width / 390) * 844 * 3.6);
    const info = await sharp(origemHero).extract({ left: 0, top: 0, width: meta.width, height: Math.round(altura) }).webp({ quality: 74 }).toFile(join(destino, "hero-phone.webp"));
    tamanhos["hero-phone"] = { mobile: { w: info.width, h: info.height } };
    console.log("ok", "hero-phone.webp", `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
  }

  writeFileSync(arquivoTamanhos, JSON.stringify(tamanhos, null, 2) + "\n");
} finally {
  proc.kill();
  await esperar(300);
  try {
    rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
  } catch {
    // o Windows ainda segura arquivos do navegador por um instante: a pasta temporária some depois
  }
}
