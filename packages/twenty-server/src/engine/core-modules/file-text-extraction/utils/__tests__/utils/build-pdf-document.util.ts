// Page texts must not contain parentheses or backslashes, which PDF strings escape.
// A 1pt font in lines of 1,000 characters keeps long texts on the page, where pdfjs reads them.
export const buildPdfDocument = (pageTexts: string[]): Buffer => {
  const fontObjectNumber = 3 + pageTexts.length * 2;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pageTexts.map((_, pageIndex) => `${3 + pageIndex * 2} 0 R`).join(' ')}] /Count ${pageTexts.length} >>`,
    ...pageTexts.flatMap((pageText, pageIndex) => {
      const textLines = pageText.match(/.{1,1000}/g) ?? [];
      const contentStream = `BT /F1 1 Tf 1 TL 10 780 Td ${textLines.map((textLine) => `(${textLine}) Tj T*`).join(' ')} ET`;

      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontObjectNumber} 0 R >> >> /Contents ${4 + pageIndex * 2} 0 R >>`,
        `<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream`,
      ];
    }),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];

  let pdf = '%PDF-1.4\n';
  const objectOffsets: number[] = [];

  for (const [objectIndex, object] of objects.entries()) {
    objectOffsets.push(pdf.length);
    pdf += `${objectIndex + 1} 0 obj\n${object}\nendobj\n`;
  }

  const crossReferenceOffset = pdf.length;
  const crossReferenceEntries = objectOffsets
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)
    .join('');

  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${crossReferenceEntries}`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${crossReferenceOffset}\n%%EOF`;

  return Buffer.from(pdf, 'latin1');
};
