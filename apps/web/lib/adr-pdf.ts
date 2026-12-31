import { jsPDF } from 'jspdf';

export function createAdrPdf(markdown: string): Blob {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 52;
  const contentWidth = pageWidth - margin * 2;
  let y = 58;

  const ensureSpace = (height: number) => {
    if (y + height > pageHeight - margin) {
      pdf.addPage();
      y = margin;
    }
  };

  const writeText = (
    text: string,
    fontSize: number,
    fontStyle: 'normal' | 'bold',
    color: number[],
  ) => {
    pdf.setFont('helvetica', fontStyle);
    pdf.setFontSize(fontSize);
    pdf.setTextColor(color[0], color[1], color[2]);
    const wrapped = pdf.splitTextToSize(text, contentWidth) as string[];
    ensureSpace(wrapped.length * (fontSize + 5) + 4);
    pdf.text(wrapped, margin, y);
    y += wrapped.length * (fontSize + 5) + 4;
  };

  for (const sourceLine of markdown.split(/\r?\n/)) {
    const trimmed = sourceLine.trim();
    if (!trimmed || trimmed === '---') {
      y += trimmed ? 9 : 4;
      continue;
    }

    const links: string[] = [];
    const line = trimmed.replace(
      /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
      (_match, label: string, url: string) => {
        links.push(url);
        return label;
      },
    );
    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(line);
    const text = line
      .replace(/^>\s?/, '')
      .replace(/^[-*]\s+/, '• ')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/\*(.+?)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1');

    if (headingMatch) {
      const level = headingMatch[1].length;
      writeText(
        headingMatch[2],
        level === 1 ? 20 : level === 2 ? 15 : level === 3 ? 12 : 10,
        'bold',
        [24, 32, 50],
      );
    } else {
      writeText(
        text,
        trimmed.startsWith('>') ? 10 : 10.5,
        'normal',
        trimmed.startsWith('>') ? [71, 85, 105] : [51, 65, 85],
      );
    }

    for (const url of links) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(79, 70, 229);
      const wrappedUrl = pdf.splitTextToSize(url, contentWidth) as string[];
      ensureSpace(wrappedUrl.length * 11 + 2);
      for (const urlLine of wrappedUrl) {
        pdf.text(urlLine, margin + 10, y);
        pdf.link(margin + 10, y - 8, Math.min(pdf.getTextWidth(urlLine), contentWidth - 10), 12, {
          url,
        });
        y += 11;
      }
      y += 2;
    }
  }

  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text('DecisionVault ADR Studio', margin, pageHeight - 24);
    pdf.text(`${page} / ${pages}`, pageWidth - margin, pageHeight - 24, { align: 'right' });
  }

  return pdf.output('blob');
}
