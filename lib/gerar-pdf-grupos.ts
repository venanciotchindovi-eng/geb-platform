// Gera o PDF da lista de grupos diretamente no navegador (sem servidor).
// As bibliotecas são carregadas só quando o botão é clicado.

export type LinhaGrupo = {
  numero: string;
  grupo: string;
  responsavel: string;
  contacto: string;
  localizacao: string;
  supervisor: string;
  estado: string;      // texto para mostrar ("Ativo")
  estadoChave: string; // "ativo" | "inativo" | ...
};

type Cor = [number, number, number];

const COR: Record<string, Cor> = {
  noite: [23, 17, 12],
  ouro: [240, 201, 58],
  laranja: [221, 107, 36],
  papel: [246, 241, 226],
  tinta: [33, 29, 22],
  linha: [221, 211, 184],
  zebra: [250, 247, 238],
  rodape: [110, 100, 85],
};

const COR_ESTADO: Record<string, Cor> = {
  ativo: [46, 125, 79],
  em_acompanhamento: [176, 130, 20],
  inativo: [138, 74, 58],
  encerrado: [120, 120, 120],
};

const RESUMO: { chave: string; rotulo: string }[] = [
  { chave: 'ativo', rotulo: 'Ativos' },
  { chave: 'em_acompanhamento', rotulo: 'Em acompanhamento' },
  { chave: 'inativo', rotulo: 'Inativos' },
  { chave: 'encerrado', rotulo: 'Encerrados' },
];

export async function construirPdfGrupos(linhas: LinhaGrupo[], tituloFiltro: string) {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const m = 12;
  const hoje = new Date().toLocaleDateString('pt-AO', { day: '2-digit', month: 'long', year: 'numeric' });

  // ── Cabeçalho de marca ──────────────────────────────────────────
  doc.setFillColor(...COR.noite);
  doc.rect(0, 0, W, 28, 'F');
  doc.setFillColor(...COR.laranja);
  doc.rect(0, 28, W, 1.4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(...COR.ouro);
  doc.text('GEB', m, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COR.papel);
  doc.text('Departamento de Grupos de Estudo Bíblico', m, 22.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('Lista de Grupos', W - m, 14, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`${tituloFiltro}  ·  ${hoje}`, W - m, 21, { align: 'right' });

  // ── Cartões de resumo ───────────────────────────────────────────
  const caixas = [{ chave: 'total', rotulo: 'Total de grupos' }, ...RESUMO];
  const gap = 4;
  const largura = (W - 2 * m - gap * (caixas.length - 1)) / caixas.length;
  const topo = 35;
  caixas.forEach((c, i) => {
    const x = m + i * (largura + gap);
    const valor = c.chave === 'total' ? linhas.length : linhas.filter((l) => l.estadoChave === c.chave).length;
    doc.setFillColor(...COR.papel);
    doc.roundedRect(x, topo, largura, 16, 2, 2, 'F');
    doc.setFillColor(...(c.chave === 'total' ? COR.laranja : COR_ESTADO[c.chave]));
    doc.roundedRect(x, topo, 1.6, 16, 0.8, 0.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...COR.tinta);
    doc.text(String(valor), x + 6, topo + 8.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COR.rodape);
    doc.text(c.rotulo, x + 6, topo + 13.2);
  });

  // ── Tabela ──────────────────────────────────────────────────────
  autoTable(doc, {
    startY: 57,
    margin: { top: 16, left: m, right: m, bottom: 17 },
    head: [['Nº', 'Grupo', 'Responsável', 'Contacto', 'Localização', 'Supervisor', 'Estado']],
    body: linhas.map((l) => [l.numero, l.grupo, l.responsavel, l.contacto, l.localizacao, l.supervisor, l.estado]),
    theme: 'plain',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: { top: 2.4, bottom: 2.4, left: 2.5, right: 2.5 },
      textColor: COR.tinta,
      valign: 'middle',
    },
    headStyles: { fillColor: COR.noite, textColor: COR.papel, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: COR.zebra },
    columnStyles: {
      0: { cellWidth: 14, fontStyle: 'bold', textColor: COR.laranja },
      1: { cellWidth: 48, fontStyle: 'bold' },
      2: { cellWidth: 52 },
      3: { cellWidth: 28 },
      4: { cellWidth: 53 },
      5: { cellWidth: 40 },
      6: { cellWidth: 38 },
    },
    didParseCell: (d) => {
      if (d.section === 'body' && d.column.index === 6) {
        d.cell.styles.textColor = COR_ESTADO[linhas[d.row.index].estadoChave] ?? COR.tinta;
        d.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawCell: (d) => {
      if (d.section === 'body') {
        doc.setDrawColor(...COR.linha);
        doc.setLineWidth(0.15);
        doc.line(d.cell.x, d.cell.y + d.cell.height, d.cell.x + d.cell.width, d.cell.y + d.cell.height);
      }
    },
  });

  // ── Rodapé e numeração em todas as páginas ──────────────────────
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    if (i > 1) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...COR.laranja);
      doc.text('GEB', m, 10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...COR.rodape);
      doc.text('Lista de Grupos', m + 9, 10);
    }
    doc.setDrawColor(...COR.laranja);
    doc.setLineWidth(0.4);
    doc.line(m, H - 12, W - m, H - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COR.rodape);
    doc.text(
      'Ministério El Shalom  ·  Rua Principal da Mitcha, depois da ponte, lado direito - Lubango  ·  923 488 620  ·  923 708 028  ·  927 679 333',
      m,
      H - 7
    );
    doc.text(`Página ${i} de ${total}`, W - m, H - 7, { align: 'right' });
  }

  return doc;
}

export async function gerarPdfGrupos(linhas: LinhaGrupo[], tituloFiltro: string, nomeFicheiro: string) {
  const doc = await construirPdfGrupos(linhas, tituloFiltro);
  doc.save(nomeFicheiro);
}
