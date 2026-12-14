// Utilitários partilhados para listagem, impressão e exportação de grupos.

const estadoLabel: Record<string, string> = {
  ativo: 'Ativo',
  em_acompanhamento: 'Em Acompanhamento',
  inativo: 'Inativo',
  encerrado: 'Encerrado',
};

export function rotuloEstado(estado: string): string {
  return estadoLabel[estado] ?? estado;
}

// "GEB 80" -> 80. Sem número, vai para o fim da lista.
export function numeroDoGrupo(numero: string | null | undefined): number {
  const m = (numero ?? '').match(/\d+/);
  return m ? parseInt(m[0], 10) : Number.MAX_SAFE_INTEGER;
}

// Número uniforme para mostrar em listas impressas: "GEB-04", "004" e "4" -> "004".
export function numeroExibicao(numero: string | null | undefined): string {
  const m = (numero ?? '').match(/\d+/);
  return m ? m[0].replace(/^0+(?=\d)/, '').padStart(3, '0') : (numero ?? '—');
}

// Ordem crescente pelo número (GEB 2 antes de GEB 10, e não o contrário).
export function ordenarGrupos<T extends { numero_grupo?: string | null }>(grupos: T[]): T[] {
  return [...grupos].sort((a, b) => {
    const diff = numeroDoGrupo(a.numero_grupo) - numeroDoGrupo(b.numero_grupo);
    if (diff !== 0) return diff;
    return (a.numero_grupo ?? '').localeCompare(b.numero_grupo ?? '', 'pt', { numeric: true });
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function exportarGruposCSV(grupos: any[], nomeFicheiro = 'grupos-geb.csv') {
  const colunas = [
    'Nº', 'Grupo', 'Responsável', 'Telefone', 'Email',
    'Bairro', 'Município', 'Província', 'Supervisor', 'Estado', 'Data de abertura',
  ];

  const celula = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

  const linhas = grupos.map((g) => [
    g.numero_grupo,
    g.nome_grupo,
    g.responsavel_nome,
    g.responsavel_telefone,
    g.responsavel_email,
    g.bairro,
    g.municipio,
    g.provincia,
    g.supervisores?.profiles?.nome_completo,
    rotuloEstado(g.estado),
    g.data_abertura,
  ]);

  // Separador ";" e BOM UTF-8: o Excel em português abre com colunas e acentos corretos.
  const csv = '\uFEFF' + [colunas, ...linhas].map((l) => l.map(celula).join(';')).join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeFicheiro;
  a.click();
  URL.revokeObjectURL(url);
}
