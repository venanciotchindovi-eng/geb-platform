'use client';

import { useState } from 'react';
import { gerarPdfGrupos, type LinhaGrupo } from '@/lib/gerar-pdf-grupos';

export default function PrintButton({
  linhas,
  tituloFiltro,
  nomeFicheiro,
}: {
  linhas: LinhaGrupo[];
  tituloFiltro: string;
  nomeFicheiro: string;
}) {
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState('');

  async function baixar() {
    setErro('');
    setGerando(true);
    try {
      await gerarPdfGrupos(linhas, tituloFiltro, nomeFicheiro);
    } catch {
      setErro('Não foi possível gerar o PDF. Tenta novamente.');
    } finally {
      setGerando(false);
    }
  }

  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 print:hidden">
      <button
        onClick={baixar}
        disabled={gerando || linhas.length === 0}
        className="rounded-full bg-vine px-6 py-2.5 text-sm font-medium text-paper transition hover:bg-vine-deep disabled:opacity-60"
      >
        {gerando ? 'A gerar PDF...' : '⬇ Baixar PDF'}
      </button>
      <button
        onClick={() => window.print()}
        className="rounded-full border border-vine px-6 py-2.5 text-sm font-medium text-vine transition hover:bg-vine/10"
      >
        Imprimir
      </button>
      <a
        href="/dashboard/grupos"
        className="rounded-full border border-line px-6 py-2.5 text-sm text-ink/70 transition hover:border-ink/40"
      >
        ← Voltar aos Grupos
      </a>
      {erro && <p className="text-sm text-clay">{erro}</p>}
    </div>
  );
}
