import { posix } from 'path';

import { isUndefined } from '@sniptt/guards';
import { type File as ZipEntry } from 'unzipper';

import { FileTextExtractionError } from 'src/engine/core-modules/file-text-extraction/errors/file-text-extraction.error';
import { type XlsxSheet } from 'src/engine/core-modules/file-text-extraction/types/xlsx-sheet.type';
import { getXmlLocalName } from 'src/engine/core-modules/file-text-extraction/utils/get-xml-local-name.util';
import { parseOfficeDocumentEntryOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/parse-office-document-entry-or-throw.util';

export const readXlsxSheetsOrThrow = async (
  entries: Map<string, ZipEntry>,
): Promise<XlsxSheet[]> => {
  const workbookEntry = entries.get('xl/workbook.xml');
  const relationshipsEntry = entries.get('xl/_rels/workbook.xml.rels');

  if (isUndefined(workbookEntry) || isUndefined(relationshipsEntry)) {
    throw new FileTextExtractionError(
      'The workbook has no xl/workbook.xml or no xl/_rels/workbook.xml.rels',
      'FILE_CONTENT_UNREADABLE',
    );
  }

  const entryPathByRelationshipId = new Map<string, string>();

  await parseOfficeDocumentEntryOrThrow({
    entry: relationshipsEntry,
    onOpenTag: ({ name, attributes }) => {
      if (getXmlLocalName(name) !== 'Relationship') {
        return;
      }

      const target = attributes.Target ?? '';

      entryPathByRelationshipId.set(
        attributes.Id ?? '',
        target.startsWith('/') ? target.slice(1) : posix.join('xl', target),
      );
    },
  });

  const sheets: XlsxSheet[] = [];

  await parseOfficeDocumentEntryOrThrow({
    entry: workbookEntry,
    onOpenTag: ({ name, attributes }) => {
      if (getXmlLocalName(name) !== 'sheet') {
        return;
      }

      const relationshipId = attributes['r:id'] ?? '';
      const entryPath = entryPathByRelationshipId.get(relationshipId);
      const entry = isUndefined(entryPath) ? undefined : entries.get(entryPath);

      if (isUndefined(entry)) {
        throw new FileTextExtractionError(
          `The workbook links sheet ${relationshipId} to no file of the archive`,
          'FILE_CONTENT_UNREADABLE',
        );
      }

      sheets.push({ name: attributes.name ?? '', entry });
    },
  });

  return sheets;
};
