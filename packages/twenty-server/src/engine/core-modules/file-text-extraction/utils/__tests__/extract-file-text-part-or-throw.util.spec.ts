import { readFile } from 'fs/promises';
import { join } from 'path';

import { DOCX_MIME_TYPE } from 'src/engine/core-modules/file-text-extraction/constants/docx-mime-type.constant';
import { FILE_TEXT_PART_MAX_BYTE_LENGTH } from 'src/engine/core-modules/file-text-extraction/constants/file-text-part-max-byte-length.constant';
import { OFFICE_DOCUMENT_MAX_UNCOMPRESSED_SIZE_BYTES } from 'src/engine/core-modules/file-text-extraction/constants/office-document-max-uncompressed-size-bytes.constant';
import { XLSX_MIME_TYPE } from 'src/engine/core-modules/file-text-extraction/constants/xlsx-mime-type.constant';
import { buildPdfDocument } from 'src/engine/core-modules/file-text-extraction/utils/__tests__/utils/build-pdf-document.util';
import { buildZipArchive } from 'src/engine/core-modules/file-text-extraction/utils/__tests__/utils/build-zip-archive.util';

const WORD_NAMESPACE =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

const readSampleFile = (filename: string) =>
  readFile(
    join(
      __dirname,
      '../../../../workspace-manager/dev-seeder/data/sample-files',
      filename,
    ),
  );

const buildWordDocument = (paragraphs: string[]) =>
  buildZipArchive({
    'word/document.xml': `<w:document ${WORD_NAMESPACE}><w:body>${paragraphs
      .map((paragraph) => `<w:p><w:r><w:t>${paragraph}</w:t></w:r></w:p>`)
      .join('')}</w:body></w:document>`,
  });

const buildWorkbook = (sheets: { name: string; rows: string[][] }[]) =>
  buildZipArchive({
    'xl/workbook.xml': `<workbook xmlns:r="r"><sheets>${sheets
      .map(
        ({ name }, sheetIndex) =>
          `<sheet name="${name}" r:id="rId${sheetIndex + 1}"/>`,
      )
      .join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships>${sheets
      .map(
        (_, sheetIndex) =>
          `<Relationship Id="rId${sheetIndex + 1}" Target="worksheets/sheet${sheetIndex + 1}.xml"/>`,
      )
      .join('')}</Relationships>`,
    ...Object.fromEntries(
      sheets.map(({ rows }, sheetIndex) => [
        `xl/worksheets/sheet${sheetIndex + 1}.xml`,
        `<worksheet><sheetData>${rows
          .map(
            (cells) =>
              `<row>${cells
                .map((cell) => `<c t="inlineStr"><is><t>${cell}</t></is></c>`)
                .join('')}</row>`,
          )
          .join('')}</sheetData></worksheet>`,
      ]),
    ),
  });

// unzipper keeps the timers it finds when loaded, so it must load after the real ones are back
jest.useRealTimers();

const extractFileTextPartOrThrow = async (
  ...parameters: Parameters<
    typeof import('src/engine/core-modules/file-text-extraction/utils/extract-file-text-part-or-throw.util').extractFileTextPartOrThrow
  >
) => {
  const { extractFileTextPartOrThrow } =
    await import('src/engine/core-modules/file-text-extraction/utils/extract-file-text-part-or-throw.util');

  return extractFileTextPartOrThrow(...parameters);
};

describe('extractFileTextPartOrThrow', () => {
  describe('plain text', () => {
    it('should read a whole small file', async () => {
      const filePart = await extractFileTextPartOrThrow({
        content: Buffer.from('name,amount\nAcme,100'),
        mimeType: 'text/csv',
        offset: 0,
      });

      expect(filePart).toEqual({ text: 'name,amount\nAcme,100' });
    });

    it('should read a large file in parts counted in characters', async () => {
      const text = 'é'.repeat(FILE_TEXT_PART_MAX_BYTE_LENGTH);

      const firstPart = await extractFileTextPartOrThrow({
        content: Buffer.from(text),
        mimeType: 'text/plain',
        offset: 0,
      });

      expect(firstPart.nextOffset).toBe(FILE_TEXT_PART_MAX_BYTE_LENGTH / 2);
      expect(Buffer.byteLength(firstPart.text)).toBe(
        FILE_TEXT_PART_MAX_BYTE_LENGTH,
      );

      const secondPart = await extractFileTextPartOrThrow({
        content: Buffer.from(text),
        mimeType: 'text/plain',
        offset: firstPart.nextOffset ?? 0,
      });

      expect(secondPart.nextOffset).toBeUndefined();
      expect(firstPart.text + secondPart.text).toBe(text);
    });

    it('should refuse an offset past the end of the file', async () => {
      await expect(
        extractFileTextPartOrThrow({
          content: Buffer.from('short'),
          mimeType: 'application/json',
          offset: 5,
        }),
      ).rejects.toMatchObject({ code: 'OFFSET_OUT_OF_RANGE' });
    });

    it('should report a file without text', async () => {
      await expect(
        extractFileTextPartOrThrow({
          content: Buffer.from('  \n '),
          mimeType: 'text/plain',
          offset: 0,
        }),
      ).rejects.toMatchObject({ code: 'FILE_HAS_NO_TEXT' });
    });
  });

  describe('PDF', () => {
    it('should read a PDF with its page numbers', async () => {
      const filePart = await extractFileTextPartOrThrow({
        content: await readSampleFile('sample-contract.pdf'),
        mimeType: 'application/pdf',
        offset: 0,
      });

      expect(filePart).toEqual({
        text: '[Page 1 of 1]\nSample Contract Document',
      });
    });

    it('should stop before the first page that does not fit and continue from it', async () => {
      const pageText = 'word '.repeat(6_000);
      const content = buildPdfDocument([pageText, pageText, pageText]);

      const firstPart = await extractFileTextPartOrThrow({
        content,
        mimeType: 'application/pdf',
        offset: 0,
      });

      expect(firstPart.nextOffset).toBe(2);
      expect(firstPart.text).toContain('[Page 2 of 3]');
      expect(firstPart.text).not.toContain('[Page 3 of 3]');

      const secondPart = await extractFileTextPartOrThrow({
        content,
        mimeType: 'application/pdf',
        offset: 2,
      });

      expect(secondPart.nextOffset).toBeUndefined();
      expect(secondPart.text.startsWith('[Page 3 of 3]')).toBe(true);
    });

    it('should cut a page larger than a part and continue with the next page', async () => {
      const filePart = await extractFileTextPartOrThrow({
        content: buildPdfDocument(['word '.repeat(20_000), 'Last page']),
        mimeType: 'application/pdf',
        offset: 0,
      });

      expect(filePart.nextOffset).toBe(1);
      expect(Buffer.byteLength(filePart.text)).toBeLessThanOrEqual(
        FILE_TEXT_PART_MAX_BYTE_LENGTH,
      );
      expect(filePart.text).toContain(
        '[The rest of page 1 is too long to read]',
      );
    });

    it('should report a PDF with only empty pages', async () => {
      await expect(
        extractFileTextPartOrThrow({
          content: buildPdfDocument(['', '']),
          mimeType: 'application/pdf',
          offset: 0,
        }),
      ).rejects.toMatchObject({ code: 'FILE_HAS_NO_TEXT' });
    });

    it('should refuse an offset past the last page', async () => {
      await expect(
        extractFileTextPartOrThrow({
          content: buildPdfDocument(['Only page']),
          mimeType: 'application/pdf',
          offset: 1,
        }),
      ).rejects.toMatchObject({ code: 'OFFSET_OUT_OF_RANGE' });
    });
  });

  describe('Word', () => {
    it('should read the text of runs, tabs and breaks, without deleted text or tab stops', async () => {
      const content = await buildZipArchive({
        'word/document.xml': `<w:document ${WORD_NAMESPACE}><w:body>
          <w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="720"/></w:tabs></w:pPr><w:r><w:t>Terms &amp; conditions</w:t></w:r></w:p>
          <w:p/>
          <w:p><w:r><w:t xml:space="preserve">Payment within </w:t><w:tab/><w:t>30 days</w:t><w:br/><w:t>Net</w:t></w:r><w:del><w:r><w:delText>60 days</w:delText></w:r></w:del></w:p>
        </w:body></w:document>`,
      });

      const filePart = await extractFileTextPartOrThrow({
        content,
        mimeType: DOCX_MIME_TYPE,
        offset: 0,
      });

      expect(filePart).toEqual({
        text: 'Terms & conditions\nPayment within \t30 days\nNet',
      });
    });

    it('should read a long document in parts counted in paragraphs', async () => {
      const paragraph = 'a'.repeat(30_000);
      const content = await buildWordDocument([
        paragraph,
        paragraph,
        `${paragraph}end`,
      ]);

      const firstPart = await extractFileTextPartOrThrow({
        content,
        mimeType: DOCX_MIME_TYPE,
        offset: 0,
      });

      expect(firstPart.nextOffset).toBe(2);
      expect(firstPart.text).toBe(`${paragraph}\n${paragraph}`);

      const secondPart = await extractFileTextPartOrThrow({
        content,
        mimeType: DOCX_MIME_TYPE,
        offset: 2,
      });

      expect(secondPart).toEqual({ text: `${paragraph}end` });
    });

    it('should refuse an offset past the last paragraph', async () => {
      await expect(
        extractFileTextPartOrThrow({
          content: await buildWordDocument(['One', 'Two']),
          mimeType: DOCX_MIME_TYPE,
          offset: 2,
        }),
      ).rejects.toMatchObject({ code: 'OFFSET_OUT_OF_RANGE' });
    });

    it('should refuse an archive that unpacks above the limit', async () => {
      const content = await buildZipArchive({
        'word/document.xml': Buffer.alloc(
          OFFICE_DOCUMENT_MAX_UNCOMPRESSED_SIZE_BYTES + 1,
        ),
      });

      await expect(
        extractFileTextPartOrThrow({
          content,
          mimeType: DOCX_MIME_TYPE,
          offset: 0,
        }),
      ).rejects.toMatchObject({ code: 'FILE_TOO_LARGE' });
    });
  });

  describe('Excel', () => {
    it('should list the sheets, then read their rows as CSV', async () => {
      const content = await buildZipArchive({
        'xl/workbook.xml':
          '<workbook xmlns:r="r"><sheets><sheet name="Deals" r:id="rId1"/><sheet name="Empty" r:id="rId2"/></sheets></workbook>',
        'xl/_rels/workbook.xml.rels':
          '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/></Relationships>',
        'xl/sharedStrings.xml':
          '<sst><si><t>Name</t></si><si><r><t>Big </t></r><r><t>Deal</t></r><rPh><t>biggu</t></rPh></si></sst>',
        'xl/worksheets/sheet1.xml': `<worksheet><dimension ref="A1:C3"/><sheetData>
          <row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="inlineStr"><is><t>Amount</t></is></c><c r="C1" t="inlineStr"><is><t>Won</t></is></c></row>
          <row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2"><v>1500.5</v></c><c r="C2" t="b"><v>1</v></c></row>
          <row r="3"><c r="A3" t="inlineStr"><is><t>Acme, "Inc"</t></is></c><c r="C3" t="b"><v>0</v></c></row>
        </sheetData></worksheet>`,
        'xl/worksheets/sheet2.xml': '<worksheet><sheetData/></worksheet>',
      });

      const filePart = await extractFileTextPartOrThrow({
        content,
        mimeType: XLSX_MIME_TYPE,
        offset: 0,
      });

      expect(filePart).toEqual({
        text: [
          'The workbook has 2 sheets:',
          '- "Deals" (A1:C3), first row: Name, Amount, Won',
          '- "Empty": empty',
          '',
          'Sheet "Deals":',
          'Name,Amount,Won',
          'Big Deal,1500.5,TRUE',
          '"Acme, ""Inc""",,FALSE',
        ].join('\n'),
      });
    });

    it('should read a large sheet in parts that repeat its first row', async () => {
      const longCell = 'x'.repeat(1_000);
      const content = await buildWorkbook([
        {
          name: 'Deals',
          rows: [
            ['Name', 'Notes'],
            ...Array.from({ length: 100 }, (_, rowIndex) => [
              `Deal ${rowIndex + 1}`,
              longCell,
            ]),
          ],
        },
        { name: 'Owners', rows: [['Owner'], ['Ada']] },
      ]);

      const firstPart = await extractFileTextPartOrThrow({
        content,
        mimeType: XLSX_MIME_TYPE,
        offset: 0,
      });

      expect(firstPart.nextSheetName).toBe('Deals');
      expect(firstPart.nextOffset).toBeGreaterThan(1);

      const secondPart = await extractFileTextPartOrThrow({
        content,
        mimeType: XLSX_MIME_TYPE,
        offset: firstPart.nextOffset ?? 0,
        sheetName: firstPart.nextSheetName,
      });

      expect(secondPart.nextOffset).toBeUndefined();
      expect(
        secondPart.text.startsWith(
          `Sheet "Deals", continued:\nName,Notes\nDeal ${firstPart.nextOffset},`,
        ),
      ).toBe(true);
      expect(secondPart.text.endsWith('Sheet "Owners":\nOwner\nAda')).toBe(
        true,
      );
    });

    it('should name the sheets when the requested one does not exist', async () => {
      await expect(
        extractFileTextPartOrThrow({
          content: await buildWorkbook([{ name: 'Deals', rows: [['A']] }]),
          mimeType: XLSX_MIME_TYPE,
          offset: 0,
          sheetName: 'Leads',
        }),
      ).rejects.toMatchObject({
        code: 'SHEET_NOT_FOUND',
        message:
          'The workbook has no sheet named "Leads". Its sheets are: "Deals"',
      });
    });

    it('should read a workbook saved by a spreadsheet application', async () => {
      const filePart = await extractFileTextPartOrThrow({
        content: await readSampleFile('budget-2024.xlsx'),
        mimeType: XLSX_MIME_TYPE,
        offset: 0,
      });

      expect(filePart.text.startsWith('The workbook has')).toBe(true);
      expect(filePart.nextOffset).toBeUndefined();
    });
  });

  it('should refuse a file type it cannot read', async () => {
    await expect(
      extractFileTextPartOrThrow({
        content: Buffer.from('zip'),
        mimeType: 'application/zip',
        offset: 0,
      }),
    ).rejects.toMatchObject({ code: 'UNSUPPORTED_FILE_TYPE' });
  });
});
