import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ordenarGrupos, rotuloEstado } from '@/lib/grupos-utils';
import type { EstadoGrupo } from '@/types/database.types';
import PrintButton from './PrintButton';

const estadosValidos: EstadoGrupo[] = ['ativo', 'em_acompanhamento', 'inativo', 'encerrado'];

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

  const dataHoje = new Date().toLocaleDateString('pt-AO', {
    day: '2-digit', month: 'long', year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-white p-8 text-black print:p-0">
      <style>{`@page { size: A4 landscape; margin: 12mm; }`}</style>

      <PrintButton />

      <header className="mb-4 border-b border-black pb-3">
        <h1 className="text-xl font-bold">
          GEB — Grupo de Estudo Bíblico · Lista de Grupos
        </h1>
        <p className="text-sm">
          {filtro ? `Estado: ${rotuloEstado(filtro)} · ` : 'Todos os estados · '}
          {grupos.length} {grupos.length === 1 ? 'grupo' : 'grupos'} · {dataHoje}
        </p>
      </header>

      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="border-b border-black text-left">
            {['Nº', 'Grupo', 'Responsável', 'Contacto', 'Localização', 'Supervisor', 'Estado'].map((h) => (
              <th key={h} className="px-2 py-1.5 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grupos.map((g) => (
            <tr key={g.id} className="break-inside-avoid border-b border-gray-300">
              <td className="px-2 py-1.5 font-mono">{g.numero_grupo}</td>
              <td className="px-2 py-1.5 font-medium">{g.nome_grupo}</td>
              <td className="px-2 py-1.5">{g.responsavel_nome}</td>
              <td className="px-2 py-1.5">{g.responsavel_telefone ?? '—'}</td>
              <td className="px-2 py-1.5">
                {[g.bairro, g.municipio].filter(Boolean).join(', ') || '—'}
              </td>
              <td className="px-2 py-1.5">
                {g.supervisores?.profiles?.nome_completo ?? '—'}
              </td>
              <td className="px-2 py-1.5">{rotuloEstado(g.estado)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {grupos.length === 0 && (
        <p className="py-10 text-center text-sm text-gray-500">Nenhum grupo encontrado.</p>
      )}
    </div>
  );
}
