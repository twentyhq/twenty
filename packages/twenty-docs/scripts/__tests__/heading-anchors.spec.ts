import { describe, expect, it } from 'vitest';

import {
  extractAnchorLinks,
  extractHeadingAnchors,
  toEnglishPage,
} from '../heading-anchors';

const getAnchors = (content: string) =>
  extractHeadingAnchors(content).map((heading) => heading.anchor);

describe('extractHeadingAnchors', () => {
  it('derives the anchors Mintlify renders', () => {
    expect(
      getAnchors(
        [
          '## What is a hotkey scope?',
          '### Logic Functions - Available Drivers',
          '## Automated CI/CD (scaffolded workflows)',
          '## Rotate `ENCRYPTION_KEY`',
          '## Company & People',
          '## 什么是热键范围？',
        ].join('\n\n'),
      ),
    ).toEqual([
      'what-is-a-hotkey-scope',
      'logic-functions-available-drivers',
      'automated-ci/cd-scaffolded-workflows',
      'rotate-encryption_key',
      'company-&-people',
      '什么是热键范围？',
    ]);
  });

  it('numbers repeated headings and honors custom anchors', () => {
    expect(
      extractHeadingAnchors(
        ['## Setup', '## Setup', '## Mise en place {#setup-guide}'].join(
          '\n\n',
        ),
      ),
    ).toEqual([
      { depth: 2, anchor: 'setup', line: 1 },
      { depth: 2, anchor: 'setup-2', line: 3 },
      { depth: 2, anchor: 'setup-guide', line: 5 },
    ]);
  });

  it('ignores headings inside code blocks', () => {
    expect(getAnchors(['```bash', '# a comment', '```'].join('\n'))).toEqual(
      [],
    );
  });
});

describe('extractAnchorLinks', () => {
  it('collects markdown and href anchors without the language prefix', () => {
    const content = [
      'See [roles](#row-level-security) and [API keys](/fr/developers/extend/api#create-an-api-key).',
      '<Card href="/user-guide/billing/overview?ref=docs#plans">Plans</Card>',
      '[No anchor](/developers/extend/api)',
    ].join('\n');

    expect(
      extractAnchorLinks({
        content,
        currentPage: 'developers/extend/apps/config/roles',
      }).map(({ page, anchor }) => ({ page, anchor })),
    ).toEqual([
      {
        page: 'developers/extend/apps/config/roles',
        anchor: 'row-level-security',
      },
      { page: 'developers/extend/api', anchor: 'create-an-api-key' },
      { page: 'user-guide/billing/overview', anchor: 'plans' },
    ]);
  });
});

describe('toEnglishPage', () => {
  it('drops the language prefix and the extension', () => {
    expect(toEnglishPage('ja/developers/extend/api.mdx')).toBe(
      'developers/extend/api',
    );
    expect(toEnglishPage('developers/extend/api.mdx')).toBe(
      'developers/extend/api',
    );
  });
});
