'use client';

export default function PrintButton() {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 print:hidden">
      <button
        onClick={() => window.print()}
        className="rounded-full bg-vine px-6 py-2.5 text-sm font-medium text-paper transition hover:bg-vine-deep"
      >
        Imprimir / Guardar como PDF
      </button>
      <a
        href="/dashboard/grupos"
        className="rounded-full border border-line px-6 py-2.5 text-sm text-ink/70 transition hover:border-ink/40"
      >
        ← Voltar aos Grupos
      </a>
      <p className="text-xs text-ink/50">
        Na janela de impressão, escolhe &quot;Guardar como PDF&quot; como destino.
      </p>
    </div>
  );
}
