import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { numeroExibicao, ordenarGrupos, rotuloEstado } from '@/lib/grupos-utils';
import type { LinhaGrupo } from '@/lib/gerar-pdf-grupos';
import type { EstadoGrupo } from '@/types/database.types';
import PrintButton from './PrintButton';

const estadosValidos: EstadoGrupo[] = ['ativo', 'em_acompanhamento', 'inativo', 'encerrado'];

const pill: Record<string, string> = {
  ativo: 'bg-[#2e7d4f]/12 text-[#2e7d4f]',
  em_acompanhamento: 'bg-[#b08214]/15 text-[#8a6410]',
  inativo: 'bg-[#8a4a3a]/12 text-[#8a4a3a]',
  encerrado: 'bg-black/8 text-black/55',
};

const corBarra: Record<string, string> = {
  total: 'bg-vine',
  ativo: 'bg-[#2e7d4f]',
  em_acompanhamento: 'bg-[#b08214]',
  inativo: 'bg-[#8a4a3a]',
  encerrado: 'bg-black/40',
};

export default async function ImprimirGruposPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { estado } = await searchParams;
  const filtro = estadosValidos.find((e) => e === estado) ?? null;

  let query = supabase
    .from('grupos')
    .select('*, supervisores(profile_id, profiles(nome_completo))');
  if (filtro) query = query.eq('estado', filtro);

  const { data } = await query;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const grupos = ordenarGrupos((data ?? []) as any[]);

  const linhas: LinhaGrupo[] = grupos.map((g) => ({
    numero: numeroExibicao(g.numero_grupo),
    grupo: g.nome_grupo ?? '-',
    responsavel: g.responsavel_nome ?? '-',
    contacto: g.responsavel_telefone ?? '-',
    localizacao: [g.bairro, g.municipio].filter(Boolean).join(', ') || '-',
    supervisor: g.supervisores?.profiles?.nome_completo ?? '-',
    estado: rotuloEstado(g.estado),
    estadoChave: g.estado,
  }));

  const dataHoje = new Date().toLocaleDateString('pt-AO', {
    day: '2-digit', month: 'long', year: 'numeric',
  });
  const tituloFiltro = filtro ? `Estado: ${rotuloEstado(filtro)}` : 'Todos os estados';
  const sufixo = filtro ? `-${filtro}` : '';
  const nomeFicheiro = `grupos-geb${sufixo}-${new Date().toISOString().slice(0, 10)}.pdf`;

  const resumo = [
    { chave: 'total', rotulo: 'Total de grupos', valor: linhas.length },
    ...(['ativo', 'em_acompanhamento', 'inativo', 'encerrado'] as const).map((c) => ({
      chave: c,
      rotulo: c === 'em_acompanhamento' ? 'Em acompanhamento' : rotuloEstado(c) + 's',
      valor: linhas.filter((l) => l.estadoChave === c).length,
    })),
  ];

  return (
    <div className="min-h-screen bg-paper-dim p-4 sm:p-8 print:bg-white print:p-0">
      <style>{`
        @page { size: A4 landscape; margin: 10mm; }
        * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      `}</style>

      <div className="mx-auto max-w-6xl">
        <PrintButton linhas={linhas} tituloFiltro={tituloFiltro} nomeFicheiro={nomeFicheiro} />

        <div className="overflow-hidden rounded-xl border border-line bg-white shadow-sm print:rounded-none print:border-0 print:shadow-none">
          {/* Cabeçalho de marca */}
          <header className="flex flex-wrap items-end justify-between gap-4 border-b-4 border-vine bg-night px-8 py-6 text-paper">
            <div>
              <p className="font-display text-4xl font-semibold leading-none text-gold">GEB</p>
              <p className="mt-2 text-sm text-paper/75">Departamento de Grupos de Estudo Bíblico</p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl">Lista de Grupos</p>
              <p className="mt-1 text-sm text-paper/75">{tituloFiltro} · {dataHoje}</p>
            </div>
          </header>

          {/* Resumo */}
          <section className="grid grid-cols-2 gap-3 bg-paper px-8 py-5 sm:grid-cols-5">
            {resumo.map((r) => (
              <div key={r.chave} className="relative overflow-hidden rounded-lg bg-white px-4 py-3 pl-5 shadow-[0_0_0_1px_rgba(221,211,184,0.7)]">
                <span className={`absolute inset-y-0 left-0 w-1.5 ${corBarra[r.chave]}`} />
                <p className="text-2xl font-semibold leading-none text-ink">{r.valor}</p>
                <p className="mt-1.5 text-[11px] text-ink/55">{r.rotulo}</p>
              </div>
            ))}
          </section>

          {/* Tabela */}
          <div className="px-8 pb-6 pt-2">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-night text-left text-paper">
                  {['Nº', 'Grupo', 'Responsável', 'Contacto', 'Localização', 'Supervisor', 'Estado'].map((h) => (
                    <th key={h} className="px-3 py-2.5 font-semibold first:rounded-l-md last:rounded-r-md">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {linhas.map((l, i) => (
                  <tr key={i} className={`break-inside-avoid border-b border-line ${i % 2 ? 'bg-paper/60' : ''}`}>
                    <td className="px-3 py-2 font-semibold text-vine-deep">{l.numero}</td>
                    <td className="px-3 py-2 font-semibold text-ink">{l.grupo}</td>
                    <td className="px-3 py-2 text-ink/85">{l.responsavel}</td>
                    <td className="px-3 py-2 text-ink/85">{l.contacto}</td>
                    <td className="px-3 py-2 text-ink/85">{l.localizacao}</td>
                    <td className="px-3 py-2 text-ink/85">{l.supervisor}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${pill[l.estadoChave] ?? ''}`}>
                        {l.estado}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {linhas.length === 0 && (
              <p className="py-10 text-center text-sm text-ink/50">Nenhum grupo encontrado.</p>
            )}
          </div>

          {/* Rodapé */}
          <footer className="border-t-2 border-vine bg-paper px-8 py-3 text-[10px] text-ink/60">
            Ministério El Shalom · Rua Principal da Mitcha, depois da ponte, lado direito — Lubango · 923 488 620 · 923 708 028 · 927 679 333
          </footer>
        </div>
      </div>
    </div>
  );
}
