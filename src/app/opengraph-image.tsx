import { ImageResponse } from "next/og";

export const alt = "NEXO · Sites e sistemas para pequenas empresas";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  const cell = (bg: string, ch: string) => (
    <div style={{ width: 70, height: 70, background: bg, color: "#F2F5FA", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, fontWeight: 700 }}>{ch}</div>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#F2F5FA", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, fontFamily: "Arial" }}>
        <div style={{ display: "flex", flexWrap: "wrap", width: 150, gap: 10 }}>
          {cell("#111111", "N")}{cell("#111111", "E")}{cell("#111111", "X")}{cell("#2F5FE3", "O")}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700, color: "#111111", letterSpacing: -3, lineHeight: 1 }}>Sites e sistemas</div>
          <div style={{ fontSize: 76, fontWeight: 700, color: "#111111", letterSpacing: -3, lineHeight: 1 }}>para pequenas empresas</div>
          <div style={{ marginTop: 28, fontSize: 28, color: "#2F3642", borderTop: "2px solid #111111", paddingTop: 20 }}>NEXO · Montes Claros, MG · atendimento em todo o Brasil</div>
        </div>
      </div>
    ),
    size,
  );
}
