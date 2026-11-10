// Logo Grade (2×2, só o O em cobalto). Paths copiados de branding/logos/01-grade — não alterar proporções.

const N =
  "M0 0L47 0L47 47L0 47ZM12.64 39.5L7.5 39.5L7.5 14.5L12.49 14.5L22.55 27.98Q22.77 28.24 23.1 28.69Q23.43 29.15 23.72 29.59Q24.01 30.02 24.12 30.28L24.3 30.28L24.3 14.5L29.44 14.5L29.44 39.5L24.45 39.5L14.17 25.69Q13.8 25.18 13.4 24.56Q13 23.94 12.82 23.61L12.64 23.61Z";
const E =
  "M53 0L100 0L100 47L53 47ZM80.69 39.5L60.5 39.5L60.5 14.5L80.47 14.5L80.47 18.95L65.97 18.95L65.97 24.52L78.79 24.52L78.79 28.93L65.97 28.93L65.97 35.02L80.69 35.02Z";
const X =
  "M0 53L47 53L47 100L0 100ZM13.77 92.5L7.5 92.5L16.5 79.34L8.37 67.5L15.01 67.5L20.18 75.41L20.36 75.41L25.5 67.5L31.73 67.5L23.57 79.34L32.57 92.5L25.94 92.5L19.93 83.24L19.74 83.24Z";
const O =
  "M53 53L100 53L100 100L53 100ZM73.29 92.94Q69.32 92.94 66.44 91.52Q63.56 90.09 62.03 87.22Q60.5 84.34 60.5 80Q60.5 75.59 62.03 72.73Q63.56 69.87 66.44 68.47Q69.32 67.06 73.29 67.06Q77.34 67.06 80.2 68.47Q83.06 69.87 84.59 72.73Q86.12 75.59 86.12 80Q86.12 84.34 84.59 87.22Q83.06 90.09 80.2 91.52Q77.34 92.94 73.29 92.94ZM73.29 88.49Q75.08 88.49 76.43 87.98Q77.77 87.47 78.69 86.45Q79.6 85.43 80.07 83.95Q80.54 82.48 80.54 80.58L80.54 79.45Q80.54 77.52 80.07 76.03Q79.6 74.53 78.69 73.53Q77.77 72.53 76.43 72.02Q75.08 71.51 73.29 71.51Q71.54 71.51 70.19 72.02Q68.85 72.53 67.93 73.53Q67.02 74.53 66.57 76.03Q66.11 77.52 66.11 79.45L66.11 80.58Q66.11 82.48 66.57 83.95Q67.02 85.43 67.93 86.45Q68.85 87.47 70.19 87.98Q71.54 88.49 73.29 88.49Z";

export const LOGO_CELLS = [N, E, X, O] as const;

type Props = { size?: number; inverted?: boolean; className?: string };

/** Só o símbolo 2×2. */
export function LogoSymbol({ size = 32, inverted = false, className }: Props) {
  const ink = inverted ? "#F2F5FA" : "#111111";
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      <path fill={ink} fillRule="evenodd" d={N} />
      <path fill={ink} fillRule="evenodd" d={E} />
      <path fill={ink} fillRule="evenodd" d={X} />
      <path fill="#2F5FE3" fillRule="evenodd" d={O} />
    </svg>
  );
}

/** Símbolo + palavra NEXO, como no primary.svg. */
export function Logo({ size = 32, inverted = false, className }: Props) {
  const ink = inverted ? "#F2F5FA" : "#111111";
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <LogoSymbol size={size} inverted={inverted} />
      <span
        className="font-sans font-bold tracking-tight leading-none"
        style={{ color: ink, fontSize: size * 0.72 }}
      >
        NEXO
      </span>
    </span>
  );
}
