import fs from 'fs';
import path from 'path';

import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
} from '../navigation/supported-languages';
import {
  canBeCustomId,
  extractHeadingAnchors,
  setHeadingCustomId,
} from './heading-anchors';
import { walkMdxFiles } from './walk-mdx-files';

// Crowdin hands translated pages back with the English link targets, so every
// internal link is re-pointed at the page's own language after each pull.
const DOCS_ROOT = path.resolve(__dirname, '..');

const LINKED_SECTIONS = [
  'getting-started',
  'user-guide',
  'developers',
  'twenty-ui',
  'ui',
];

export const localizeLinks = (content: string, language: string): string =>
  LINKED_SECTIONS.reduce(
    (result, section) =>
      result.replaceAll(
        new RegExp(
          `((?:href=["']\\/|(?<!!\\[[^\\]]*)\\]\\(\\/|https:\\/\\/docs\\.twenty\\.com\\/))${section}(?=[/'")#?\\s]|$)`,
          'g',
        ),
        `$1${language}/${section}`,
      ),
    content,
  );

// Mintlify slugs translated heading text, so a translated heading needs a custom id to keep its English anchor.
export const alignHeadingAnchors = ({
  translatedContent,
  englishContent,
}: {
  translatedContent: string;
  englishContent: string;
}): string => {
  const englishHeadings = extractHeadingAnchors(englishContent);
  const translatedHeadings = extractHeadingAnchors(translatedContent);

  const keepsEnglishOutline =
    englishHeadings.length === translatedHeadings.length &&
    englishHeadings.every(
      (heading, index) => heading.depth === translatedHeadings[index].depth,
    );

  if (!keepsEnglishOutline) {
    return translatedContent;
  }

  const lines = translatedContent.split('\n');

  englishHeadings.forEach((englishHeading, index) => {
    const translatedHeading = translatedHeadings[index];

    const canAlign =
      translatedHeading.isTopLevel &&
      !englishHeading.hasQuotes &&
      canBeCustomId(englishHeading.anchor);

    if (canAlign && translatedHeading.anchor !== englishHeading.anchor) {
      lines[translatedHeading.line - 1] = setHeadingCustomId({
        headingLine: lines[translatedHeading.line - 1],
        anchor: englishHeading.anchor,
      });
    }
  });

  return lines.join('\n');
};

const main = (): void => {
  for (const language of SUPPORTED_LANGUAGES) {
    const languageDirectory = path.join(DOCS_ROOT, language);

    if (language === DEFAULT_LANGUAGE || !fs.existsSync(languageDirectory)) {
      continue;
    }

    let changedFileCount = 0;

    for (const file of walkMdxFiles(languageDirectory)) {
      const content = fs.readFileSync(file, 'utf8');
      const englishFile = path.join(
        DOCS_ROOT,
        path.relative(languageDirectory, file),
      );
      const contentWithLocalizedLinks = localizeLinks(content, language);

      const localizedContent = fs.existsSync(englishFile)
        ? alignHeadingAnchors({
            translatedContent: contentWithLocalizedLinks,
            englishContent: fs.readFileSync(englishFile, 'utf8'),
          })
        : contentWithLocalizedLinks;

      if (localizedContent !== content) {
        fs.writeFileSync(file, localizedContent);
        changedFileCount += 1;
      }
    }

    console.log(`${language}: fixed links in ${changedFileCount} file(s)`);
  }
};

if (require.main === module) {
  main();
}
