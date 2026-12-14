import slugify from '@sindresorhus/slugify';
import { isNonEmptyString } from '@sniptt/guards';
import { type Heading, type Nodes } from 'mdast';
import { visit } from 'unist-util-visit';

import { CUSTOM_ID_PATTERN } from './heading-custom-id.mjs';
import { mdxParser } from './mdx-parser';

export type HeadingAnchor = {
  depth: number;
  anchor: string;
  line: number;
  isTopLevel: boolean;
  hasQuotes: boolean;
};

// Mirrors `slugify` in @mintlify/common: titles that encode to percent escapes keep them.
const slugifyHeadingTitle = (title: string): string => {
  const encodedTitle = encodeURIComponent(
    title.toLowerCase().trim().replace(/\s+/g, '-'),
  );

  return /%[0-9A-F]{2}/.test(encodedTitle)
    ? slugify(encodedTitle, {
        decamelize: false,
        preserveCharacters: ['%', '_'],
        lowercase: false,
      })
    : slugify(encodedTitle, { decamelize: false, preserveCharacters: ['_'] });
};

const EMOJI_PATTERN =
  /\p{Emoji_Modifier}|\p{Emoji_Modifier_Base}|\p{Emoji_Presentation}|\p{Extended_Pictographic}|[\u200D\uFE0E\uFE0F]/gu;

// Mirrors `cleanHeadingId` in @mintlify/common, which the heading component applies to its id at render.
const cleanHeadingId = (id: string) =>
  decodeURIComponent(id.replace(/%(?![0-9A-Fa-f]{2})/g, '%25'))
    .replace(/[?,;:!'"()[\]{}]/g, '')
    .replace(EMOJI_PATTERN, '');

// Mirrors `normalizeCustomId` in @mintlify/common.
const normalizeCustomId = (id: string) =>
  id
    .trim()
    .replace(/[<>"&?,;:!'()[\]{}]/g, '')
    .replace(EMOJI_PATTERN, '')
    .replace(/\s+/g, '-');

const QUOTE_PATTERN = /['"\u2018\u2019\u201C\u201D]/;

export const canBeCustomId = (anchor: string) =>
  normalizeCustomId(anchor) === anchor;

// Mirrors `getTableOfContentsTitle` in @mintlify/common, which ignores HTML and JSX.
const getHeadingTitle = (node: Nodes): string => {
  if (node.type === 'text' || node.type === 'inlineCode') {
    return node.value;
  }

  return 'children' in node
    ? node.children.map((child) => getHeadingTitle(child)).join('')
    : '';
};

const createAnchorDeduplicator = () => {
  const claimedAnchors = new Map<string, number>();

  return (anchor: string) => {
    const count = claimedAnchors.get(anchor) ?? 0;

    claimedAnchors.set(anchor, count + 1);

    if (count === 0) {
      return anchor;
    }

    const findFreeSuffix = (suffix: number): number =>
      claimedAnchors.has(`${anchor}-${suffix}`)
        ? findFreeSuffix(suffix + 1)
        : suffix;

    const suffixedAnchor = `${anchor}-${findFreeSuffix(count + 1)}`;

    claimedAnchors.set(suffixedAnchor, 1);

    return suffixedAnchor;
  };
};

export const extractHeadingAnchors = (content: string): HeadingAnchor[] => {
  const claimAnchor = createAnchorDeduplicator();
  const headings: HeadingAnchor[] = [];

  visit(
    mdxParser.parse(content),
    'heading',
    (node: Heading, _index, parent) => {
      const title = getHeadingTitle(node);
      const customId = CUSTOM_ID_PATTERN.exec(title)?.[1];

      headings.push({
        depth: node.depth,
        anchor: cleanHeadingId(
          claimAnchor(
            isNonEmptyString(customId)
              ? normalizeCustomId(customId)
              : slugifyHeadingTitle(title.replace(CUSTOM_ID_PATTERN, '')),
          ),
        ),
        line: node.position?.start.line ?? 0,
        isTopLevel: parent?.type === 'root',
        hasQuotes: QUOTE_PATTERN.test(title),
      });
    },
  );

  return headings;
};

export const setHeadingCustomId = ({
  headingLine,
  anchor,
}: {
  headingLine: string;
  anchor: string;
}) => `${headingLine.replace(CUSTOM_ID_PATTERN, '')} {#${anchor}}`;
