// Aparece na hora em que se troca de aba, enquanto o servidor busca os dados.
export default function Carregando() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <span className="sr-only">Carregando…</span>
      <div aria-hidden="true" className="animate-pulse space-y-6">
        <div className="h-9 w-48 bg-line" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 border border-line bg-white" />
          ))}
        </div>
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 border-b border-line" />
          ))}
        </div>
      </div>
    </div>
  );
}
