// Gera as imagens dos exemplos de sites: mockups/<slug>/index.html -> public/exemplos/<slug>-{desktop,mobile}.webp
// Uso: npm run mockups        (usa Edge/Chrome instalado; ou defina CHROME_PATH)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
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

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function aguardarArquivo(caminho, limiteMs = 20_000) {
  const inicio = Date.now();
  let tamanhoAnterior = -1;
  while (Date.now() - inicio < limiteMs) {
    if (existsSync(caminho)) {
      const t = statSync(caminho).size;
      if (t > 0 && t === tamanhoAnterior) return; // parou de crescer: gravação terminou
      tamanhoAnterior = t;
    }
    await esperar(250);
  }
  throw new Error(`Captura não foi gerada: ${caminho}`);
}

const tamanhos = [
  { nome: "desktop", janela: 1440, w: 1440, h: 900, escala: 1, saida: 1440 },
  // Chrome/Edge headless não abre janela com menos de 500px: o celular vai num iframe de 390px e é recortado.
  { nome: "mobile", janela: 500, w: 390, h: 844, escala: 2, saida: 780 },
];

mkdirSync(destino, { recursive: true });
const perfil = mkdtempSync(join(tmpdir(), "nexo-mock-"));
const slugs = readdirSync(origem, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith("_"))
  .map((d) => d.name);

try {
  for (const slug of slugs) {
    const url = pathToFileURL(join(origem, slug, "index.html")).href;
    for (const t of tamanhos) {
      let alvo = url;
      if (t.nome === "mobile") {
        const wrapper = join(perfil, `${slug}-wrapper.html`);
        writeFileSync(wrapper, `<!doctype html><body style="margin:0;background:#fff"><iframe src="${url}" style="width:${t.w}px;height:${t.h}px;border:0;display:block"></iframe>`);
        alvo = pathToFileURL(wrapper).href;
      }
      const png = join(perfil, `${slug}-${t.nome}.png`);
      execFileSync(navegador, [
        "--headless", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
        `--user-data-dir=${join(perfil, "p")}`,
        `--window-size=${t.janela},${t.h}`, `--force-device-scale-factor=${t.escala}`,
        "--virtual-time-budget=3000", `--screenshot=${png}`, alvo,
      ], { stdio: "ignore", timeout: 60_000 });
      await aguardarArquivo(png);
      const out = join(destino, `${slug}-${t.nome}.webp`);
      await sharp(png)
        .extract({ left: 0, top: 0, width: t.w * t.escala, height: t.h * t.escala })
        .resize({ width: t.saida })
        .webp({ quality: 84 }).toFile(out);
      console.log("ok", `${slug}-${t.nome}.webp`);
    }
  }
} finally {
  rmSync(perfil, { recursive: true, force: true });
}
