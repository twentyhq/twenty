import { posix } from 'path';

import { isDefined } from 'twenty-shared/utils';
import { type File as ZipEntry } from 'unzipper';

import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/tool/file-text-extraction/exceptions/file-text-extraction.exception';
import { getXmlLocalName } from 'src/engine/core-modules/tool/file-text-extraction/utils/get-xml-local-name.util';
import { parseOfficeDocumentEntryOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/parse-office-document-entry-or-throw.util';

type OfficePart = {
  name: string | undefined;
  entry: ZipEntry;
};

export const readOrderedOfficePartsOrThrow = async ({
  entries,
  mainPartPath,
  partElementName,
}: {
  entries: Map<string, ZipEntry>;
  mainPartPath: string;
  partElementName: string;
}): Promise<OfficePart[]> => {
  const mainPartDirectory = posix.dirname(mainPartPath);
  const relationshipsPath = `${mainPartDirectory}/_rels/${posix.basename(mainPartPath)}.rels`;
  const mainPart = entries.get(mainPartPath);
  const relationships = entries.get(relationshipsPath);

  if (!isDefined(mainPart) || !isDefined(relationships)) {
    throw new FileTextExtractionException({
      message: `The document has no ${mainPartPath} or no ${relationshipsPath}`,
      code: FileTextExtractionExceptionCode.FILE_CONTENT_UNREADABLE,
    });
  }

  const targetPathByRelationshipId = new Map<string, string>();

  await parseOfficeDocumentEntryOrThrow({
    entry: relationships,
    onOpenTag: ({ name, attributes }) => {
      if (getXmlLocalName(name) !== 'Relationship') {
        return;
      }

      targetPathByRelationshipId.set(
        attributes.Id,
        attributes.Target.startsWith('/')
          ? attributes.Target.slice(1)
          : posix.join(mainPartDirectory, attributes.Target),
      );
    },
  });

  const parts: OfficePart[] = [];

  await parseOfficeDocumentEntryOrThrow({
    entry: mainPart,
    onOpenTag: ({ name, attributes }) => {
      if (getXmlLocalName(name) !== partElementName) {
        return;
      }

      const relationshipId = attributes['r:id'];
      const targetPath = targetPathByRelationshipId.get(relationshipId);
      const entry = isDefined(targetPath) ? entries.get(targetPath) : undefined;

      if (!isDefined(entry)) {
        throw new FileTextExtractionException({
          message: `The document links ${relationshipId} to no file of the archive`,
          code: FileTextExtractionExceptionCode.FILE_CONTENT_UNREADABLE,
        });
      }

      parts.push({ name: attributes.name, entry });
    },
  });

  return parts;
};
