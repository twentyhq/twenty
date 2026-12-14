import { readFile } from 'fs/promises';
import { join } from 'path';

import { isDefined } from 'twenty-shared/utils';

import { FILE_TEXT_MAX_BYTES } from 'src/engine/core-modules/tool/file-text-extraction/constants/file-text-max-bytes.constant';
import { OFFICE_DOCUMENT_MAX_UNCOMPRESSED_SIZE_BYTES } from 'src/engine/core-modules/tool/file-text-extraction/constants/office-document-max-uncompressed-size-bytes.constant';
import { extractFileTextOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/extract-file-text-or-throw.util';

const DOCX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const XLSX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const PPTX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.presentationml.presentation';

const readSampleFile = (filename: string) =>
  readFile(
    join(
      __dirname,
      '../../../../../workspace-manager/dev-seeder/data/sample-files',
      filename,
    ),
  );

const buildWorkbook = (sheetData: string) =>
  buildZip({
    'xl/workbook.xml':
      '<workbook xmlns:r="r"><sheets><sheet name="Deals" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':
      '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/sharedStrings.xml':
      '<sst><si><t>Acme</t></si><si><r><t>Big </t></r><r><t>Deal</t></r><rPh><t>biggu</t></rPh></si></sst>',
    'xl/worksheets/sheet1.xml': `<worksheet><sheetData>${sheetData}</sheetData></worksheet>`,
  });

const buildZip = async (entries: Record<string, string | Buffer>) => {
  const { ZipArchive } = await import('archiver');
  const archive = new ZipArchive({ zlib: { level: 1 } });
  const chunks: Buffer[] = [];

  archive.on('data', (chunk: Buffer) => chunks.push(chunk));

  for (const [name, content] of Object.entries(entries)) {
    archive.append(content, { name });
  }

  await new Promise<void>((resolve, reject) => {
    archive.on('end', resolve);
    archive.on('error', reject);
    void archive.finalize();
  });

  return Buffer.concat(chunks);
};

const WORD_NAMESPACE =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

describe('extractFileTextOrThrow', () => {
  beforeAll(() => {
    jest.useRealTimers();
  });

  it('should read the text of a PDF', async () => {
    const fileText = await extractFileTextOrThrow({
      buffer: await readSampleFile('sample-contract.pdf'),
      mimeType: 'application/pdf',
    });

    expect(fileText).toEqual({ text: 'Sample Contract Document' });
  });

  it('should read the paragraphs of a Word document', async () => {
    const buffer = await buildZip({
      'word/document.xml': `<w:document ${WORD_NAMESPACE}><w:body>
        <w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="720"/></w:tabs></w:pPr><w:r><w:t>Terms &amp; conditions</w:t></w:r></w:p>
        <w:p><w:r><w:t xml:space="preserve">Payment within </w:t></w:r><w:r><w:t>30 days</w:t></w:r><w:del><w:r><w:delText>60 days</w:delText></w:r></w:del></w:p>
      </w:body></w:document>`,
    });

    const fileText = await extractFileTextOrThrow({
      buffer,
      mimeType: DOCX_MIME_TYPE,
    });

    expect(fileText).toEqual({
      text: 'Terms & conditions\nPayment within 30 days',
    });
  });

  it('should read the slides of a PowerPoint presentation', async () => {
    const fileText = await extractFileTextOrThrow({
      buffer: await readSampleFile('presentation.pptx'),
      mimeType: PPTX_MIME_TYPE,
    });

    expect(fileText).toEqual({ text: 'Slide 1\nProduct Presentation' });
  });

  it('should read the sheets of an Excel workbook as CSV', async () => {
    const fileText = await extractFileTextOrThrow({
      buffer: await readSampleFile('budget-2024.xlsx'),
      mimeType: XLSX_MIME_TYPE,
    });

    expect(fileText).toEqual({
      text: 'Sheet: Sheet1\nBudget 2024\nItem,Amount\nRevenue,"$100,000"',
    });
  });

  it('should resolve shared strings, booleans and empty cells of an Excel workbook', async () => {
    const buffer = await buildWorkbook(`
      <row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="b"><v>1</v></c></row>
      <row r="2"><c r="A2" t="s"/><c r="B2" t="s"><v>1</v></c><c r="C2"><f>SUM(1,2)</f><v>3</v></c></row>
    `);

    const fileText = await extractFileTextOrThrow({
      buffer,
      mimeType: XLSX_MIME_TYPE,
    });

    expect(fileText).toEqual({
      text: 'Sheet: Deals\nAcme,,TRUE\n,Big Deal,3',
    });
  });

  it('should throw when a cell refers to a shared string the workbook does not have', async () => {
    const buffer = await buildWorkbook(
      '<row r="1"><c r="A1" t="s"><v>9</v></c></row>',
    );

    await expect(
      extractFileTextOrThrow({ buffer, mimeType: XLSX_MIME_TYPE }),
    ).rejects.toThrow('shared string 9');
  });

  it('should read CSV and plain text files as they are', async () => {
    const csv = 'name,amount\nAcme,100';

    await expect(
      extractFileTextOrThrow({
        buffer: Buffer.from(csv),
        mimeType: 'text/csv',
      }),
    ).resolves.toEqual({ text: csv });
  });

  it('should return undefined for a file type it cannot read', async () => {
    await expect(
      extractFileTextOrThrow({
        buffer: await readSampleFile('archive.zip'),
        mimeType: 'application/zip',
      }),
    ).resolves.toBeUndefined();
  });

  it('should throw when a file holds no text', async () => {
    const buffer = await buildZip({
      'word/document.xml': `<w:document ${WORD_NAMESPACE}><w:body><w:p/></w:body></w:document>`,
    });

    await expect(
      extractFileTextOrThrow({ buffer, mimeType: DOCX_MIME_TYPE }),
    ).rejects.toThrow('The file holds no text');
  });

  it('should read a long text in parts without losing or splitting a character', async () => {
    const longText = `a${'é😀'.repeat(FILE_TEXT_MAX_BYTES / 4)}`;
    const parts: string[] = [];
    let offset: number | undefined = 0;

    while (isDefined(offset)) {
      const fileText = await extractFileTextOrThrow({
        buffer: Buffer.from(longText),
        mimeType: 'text/plain',
        offset,
      });

      parts.push(fileText?.text ?? '');
      offset = fileText?.nextOffset;
    }

    expect(parts).toHaveLength(2);
    expect(parts.join('')).toBe(longText);

    for (const part of parts) {
      expect(Buffer.byteLength(part)).toBeLessThanOrEqual(FILE_TEXT_MAX_BYTES);
      expect(Buffer.from(part).toString()).toBe(part);
    }
  });

  it('should throw when the offset is past the end of the file', async () => {
    await expect(
      extractFileTextOrThrow({
        buffer: Buffer.from('short'),
        mimeType: 'text/plain',
        offset: 5,
      }),
    ).rejects.toThrow('which holds 5 characters');
  });

  it('should refuse a document that unpacks beyond the size limit', async () => {
    const buffer = await buildZip({
      'word/document.xml': Buffer.alloc(
        OFFICE_DOCUMENT_MAX_UNCOMPRESSED_SIZE_BYTES + 1,
        ' ',
      ),
    });

    await expect(
      extractFileTextOrThrow({ buffer, mimeType: DOCX_MIME_TYPE }),
    ).rejects.toThrow('above the limit');
  });
});
