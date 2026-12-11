import { openOfficeDocumentOrThrow } from 'src/engine/core-modules/tool/tools/read-file-tool/utils/open-office-document-or-throw.util';
import { readOfficeEntryParagraphs } from 'src/engine/core-modules/tool/tools/read-file-tool/utils/read-office-entry-paragraphs.util';
import { readOrderedOfficePartsOrThrow } from 'src/engine/core-modules/tool/tools/read-file-tool/utils/read-ordered-office-parts-or-throw.util';

export const extractPptxTextOrThrow = async (
  buffer: Buffer,
): Promise<string> => {
  const entries = await openOfficeDocumentOrThrow(buffer);
  const slides = await readOrderedOfficePartsOrThrow({
    entries,
    mainPartPath: 'ppt/presentation.xml',
    partElementName: 'sldId',
  });

  const slideTexts: string[] = [];

  for (const [slideIndex, slide] of slides.entries()) {
    const slideText = await readOfficeEntryParagraphs(slide.entry);

    slideTexts.push(`Slide ${slideIndex + 1}\n${slideText}`);
  }

  return slideTexts.join('\n\n');
};
