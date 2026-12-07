import { describe, expect, it } from 'vitest';

import { alignHeadingAnchors, localizeLinks } from '../fix-translated-links';

describe('localizeLinks', () => {
  it('points markdown, href and absolute docs links at the page language', () => {
    const content = [
      'See [the guide](/user-guide/billing/overview).',
      '<Card href="/getting-started/quickstart">Start</Card>',
      'Read https://docs.twenty.com/developers/extend/api for details.',
    ].join('\n');

    expect(localizeLinks(content, 'fr')).toBe(
      [
        'See [the guide](/fr/user-guide/billing/overview).',
        '<Card href="/fr/getting-started/quickstart">Start</Card>',
        'Read https://docs.twenty.com/fr/developers/extend/api for details.',
      ].join('\n'),
    );
  });

  it('leaves already localized links untouched', () => {
    const content = [
      '[guide](/fr/user-guide/billing/overview)',
      '<Card href="/fr/user-guide">Guide</Card>',
    ].join('\n');

    expect(localizeLinks(content, 'fr')).toBe(content);
  });

  it('localizes section root links without trailing slashes, with anchors, and with queries', () => {
    const content = [
      '<Card href="/user-guide">User Guide</Card>',
      '<Card href="/user-guide/">User Guide Slash</Card>',
      '[Developers](/developers)',
      '[Developers](/developers/)',
      'Read https://docs.twenty.com/developers for details.',
      '<Card href="/user-guide#billing">Billing</Card>',
      '[Guide](/user-guide?ref=docs)',
    ].join('\n');

    expect(localizeLinks(content, 'fr')).toBe(
      [
        '<Card href="/fr/user-guide">User Guide</Card>',
        '<Card href="/fr/user-guide/">User Guide Slash</Card>',
        '[Developers](/fr/developers)',
        '[Developers](/fr/developers/)',
        'Read https://docs.twenty.com/fr/developers for details.',
        '<Card href="/fr/user-guide#billing">Billing</Card>',
        '[Guide](/fr/user-guide?ref=docs)',
      ].join('\n'),
    );
  });

  it('localizes links wrapping an image or with brackets in their text', () => {
    const content = [
      '[![Logo](/images/logo.png)](/user-guide/overview)',
      '[see [billing]](/user-guide/billing)',
    ].join('\n');

    expect(localizeLinks(content, 'fr')).toBe(
      [
        '[![Logo](/images/logo.png)](/fr/user-guide/overview)',
        '[see [billing]](/fr/user-guide/billing)',
      ].join('\n'),
    );
  });

  it('leaves images and external links untouched', () => {
    const content = [
      '![Import](/images/user-guide/import.png)',
      '![logo](/user-guide/logo.svg)',
      '[Mintlify](https://mintlify.com/docs/user-guide/overview)',
      '<Card href="/user-guides">Guides</Card>',
    ].join('\n');

    expect(localizeLinks(content, 'de')).toBe(content);
  });
});

describe('alignHeadingAnchors', () => {
  const englishContent = [
    '## Overview',
    '',
    '### What is a scope?',
    '',
    '## State management',
  ].join('\n');

  it('gives translated headings their English anchor', () => {
    const translatedContent = [
      '## Aperçu',
      '',
      "### Qu'est-ce qu'un périmètre ?",
      '',
      "## Gestion de l'état",
    ].join('\n');

    expect(
      alignHeadingAnchors({
        translatedContent,
        englishContent,
      }),
    ).toBe(
      [
        '## Aperçu {#overview}',
        '',
        "### Qu'est-ce qu'un périmètre ? {#what-is-a-scope}",
        '',
        "## Gestion de l'état {#state-management}",
      ].join('\n'),
    );
  });

  it('replaces a stale custom anchor and leaves matching headings untouched', () => {
    const translatedContent = [
      '## Overview',
      '',
      '### Was ist ein Bereich? {#old-anchor}',
      '',
      '## Zustandsverwaltung {#state-management}',
    ].join('\n');

    expect(
      alignHeadingAnchors({
        translatedContent,
        englishContent,
      }),
    ).toBe(
      [
        '## Overview',
        '',
        '### Was ist ein Bereich? {#what-is-a-scope}',
        '',
        '## Zustandsverwaltung {#state-management}',
      ].join('\n'),
    );
  });

  it('leaves a page whose heading outline drifted from English untouched', () => {
    const translatedContent = ['## Aperçu', '', "## Gestion de l'état"].join(
      '\n',
    );

    expect(
      alignHeadingAnchors({
        translatedContent,
        englishContent,
      }),
    ).toBe(translatedContent);
  });

  it('leaves a heading whose English anchor a custom id cannot carry', () => {
    const translatedContent = '## Entreprise & Personnes';

    expect(
      alignHeadingAnchors({
        translatedContent,
        englishContent: '## Company & People',
      }),
    ).toBe(translatedContent);
  });

  it('leaves a heading whose English title has quotes', () => {
    const translatedContent = '## Et ensuite';

    expect(
      alignHeadingAnchors({
        translatedContent,
        englishContent: "## What's next",
      }),
    ).toBe(translatedContent);
  });

  it('leaves a heading inside a component', () => {
    const translatedContent = [
      '<Accordion title="Agents">',
      '',
      '### Déclencheurs',
      '',
      '</Accordion>',
    ].join('\n');

    expect(
      alignHeadingAnchors({
        translatedContent,
        englishContent: [
          '<Accordion title="Agents">',
          '',
          '### Triggers',
          '',
          '</Accordion>',
        ].join('\n'),
      }),
    ).toBe(translatedContent);
  });
});
