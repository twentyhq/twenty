import { describe, expect, it } from 'vitest';

import { extractHeadingAnchors } from '../heading-anchors';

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
      expect.objectContaining({ depth: 2, anchor: 'setup', line: 1 }),
      expect.objectContaining({ depth: 2, anchor: 'setup-2', line: 3 }),
      expect.objectContaining({ depth: 2, anchor: 'setup-guide', line: 5 }),
    ]);
  });

  it('ignores headings inside code blocks', () => {
    expect(getAnchors(['```bash', '# a comment', '```'].join('\n'))).toEqual(
      [],
    );
  });
});
