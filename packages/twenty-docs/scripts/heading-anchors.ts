import slugify from '@sindresorhus/slugify';
import { isNonEmptyString, isString } from '@sniptt/guards';
import { type Heading, type Nodes } from 'mdast';
import { visit } from 'unist-util-visit';

import { isDefined } from '../../twenty-shared/src/utils/validation/isDefined';
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
} from '../navigation/supported-languages';
import { CUSTOM_ID_PATTERN } from './heading-custom-id.mjs';
import { mdxParser } from './mdx-parser';

export type HeadingAnchor = {
  depth: number;
  anchor: string;
  line: number;
};

export type AnchorLink = {
  page: string;
  anchor: string;
  line: number;
};

const TRANSLATED_LANGUAGES: string[] = SUPPORTED_LANGUAGES.filter(
  (language) => language !== DEFAULT_LANGUAGE,
);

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

// Mirrors `cleanHeadingId` in @mintlify/common, which the heading component applies to its id at render.
const cleanHeadingId = (id: string) =>
  decodeURIComponent(id.replace(/%(?![0-9A-Fa-f]{2})/g, '%25'))
    .replace(/[?,;:!'"()[\]{}]/g, '')
    .replace(
      /\p{Emoji_Modifier}|\p{Emoji_Modifier_Base}|\p{Emoji_Presentation}|\p{Extended_Pictographic}|[\u200D\uFE0E\uFE0F]/gu,
      '',
    );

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

  visit(mdxParser.parse(content), 'heading', (node: Heading) => {
    const title = getHeadingTitle(node);
    const customId = CUSTOM_ID_PATTERN.exec(title)?.[1];

    headings.push({
      depth: node.depth,
      anchor: cleanHeadingId(
        claimAnchor(
          isNonEmptyString(customId)
            ? cleanHeadingId(customId)
            : slugifyHeadingTitle(title.replace(CUSTOM_ID_PATTERN, '')),
        ),
      ),
      line: node.position?.start.line ?? 0,
    });
  });

  return headings;
};

export const setHeadingCustomId = ({
  headingLine,
  anchor,
}: {
  headingLine: string;
  anchor: string;
}) => `${headingLine.replace(CUSTOM_ID_PATTERN, '')} {#${anchor}}`;

export const toEnglishPage = (relativePath: string): string => {
  const [firstSegment, ...otherSegments] = relativePath
    .replace(/\.mdx$/, '')
    .split('/');

  return TRANSLATED_LANGUAGES.includes(firstSegment)
    ? otherSegments.join('/')
    : [firstSegment, ...otherSegments].join('/');
};

const getLinkUrl = (node: Nodes) => {
  if (node.type === 'link') {
    return node.url;
  }

  if (node.type !== 'mdxJsxFlowElement' && node.type !== 'mdxJsxTextElement') {
    return undefined;
  }

  const href = node.attributes.find(
    (attribute) =>
      attribute.type === 'mdxJsxAttribute' && attribute.name === 'href',
  )?.value;

  return isString(href) ? href : undefined;
};

const ANCHOR_URL_PATTERN = /^(\/[^?#]*)?(?:\?[^#]*)?#(.+)$/;

export const extractAnchorLinks = ({
  content,
  currentPage,
}: {
  content: string;
  currentPage: string;
}): AnchorLink[] => {
  const links: AnchorLink[] = [];

  visit(mdxParser.parse(content), (node) => {
    const url = getLinkUrl(node);
    const match = isDefined(url) ? ANCHOR_URL_PATTERN.exec(url) : null;

    if (!isDefined(match)) {
      return;
    }

    const [, linkedPath, anchor] = match;

    links.push({
      page: isString(linkedPath)
        ? toEnglishPage(linkedPath.replace(/^\/|\/$/g, ''))
        : currentPage,
      anchor,
      line: node.position?.start.line ?? 0,
    });
  });

  return links;
};
