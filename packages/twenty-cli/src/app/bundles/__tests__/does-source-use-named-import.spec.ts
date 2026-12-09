import { describe, expect, it } from 'vitest';

import { doesSourceUseNamedImport } from '@/app/bundles/does-source-use-named-import';

const doesUse = (
  fileContent: string,
  { filePath = 'card.tsx', isReExportCounted = false } = {},
) =>
  doesSourceUseNamedImport({
    fileContent,
    filePath,
    importName: 'ApprovalCard',
    moduleSpecifier: 'twenty-ui/components/feedback',
    isReExportCounted,
  });

describe('doesSourceUseNamedImport', () => {
  it.each([
    [
      'a named import rendered in JSX',
      `import { ApprovalCard } from 'twenty-ui/components/feedback';
       export const Card = () => <ApprovalCard title="Book" />;`,
    ],
    [
      'an aliased import',
      `import { ApprovalCard as Card } from 'twenty-ui/components/feedback';
       export const Approval = () => <Card title="Book" />;`,
    ],
    [
      'a namespace import',
      `import * as Feedback from 'twenty-ui/components/feedback';
       export const Card = () => <Feedback.ApprovalCard title="Book" />;`,
    ],
    [
      'a card passed to createElement',
      `import { createElement } from 'react';
       import { ApprovalCard } from 'twenty-ui/components/feedback';
       export const Card = () => createElement(ApprovalCard, { title: 'Book' });`,
    ],
  ])('accepts %s', (_case, fileContent) => {
    expect(doesUse(fileContent)).toBe(true);
  });

  it.each([
    [
      'an import that is never used',
      `import { ApprovalCard } from 'twenty-ui/components/feedback';
       export const Card = () => <div />;`,
    ],
    [
      'a type-only import',
      `import { type ApprovalCard } from 'twenty-ui/components/feedback';
       export type CardProps = Parameters<typeof ApprovalCard>[0];`,
    ],
    [
      'a card of the same name from another module',
      `import { ApprovalCard } from './approval-card';
       export const Card = () => <ApprovalCard />;`,
    ],
    [
      'another component of the feedback module',
      `import { Callout } from 'twenty-ui/components/feedback';
       export const Card = () => <Callout title="ApprovalCard" />;`,
    ],
    [
      'a namespace import that never reaches the card',
      `import * as Feedback from 'twenty-ui/components/feedback';
       export const Card = () => <Feedback.Callout title="ApprovalCard" />;`,
    ],
    ['a file that never mentions the card', `export const Card = () => null;`],
  ])('rejects %s', (_case, fileContent) => {
    expect(doesUse(fileContent)).toBe(false);
  });

  it('counts a re-export only when asked to', () => {
    const fileContent = `export { ApprovalCard } from 'twenty-ui/components/feedback';`;

    expect(doesUse(fileContent)).toBe(false);
    expect(doesUse(fileContent, { isReExportCounted: true })).toBe(true);
  });

  it('reads a plain TypeScript file', () => {
    expect(
      doesUse(
        `import { ApprovalCard } from 'twenty-ui/components/feedback';
         export const card = <TProps,>(props: TProps) => [ApprovalCard, props];`,
        { filePath: 'card.ts' },
      ),
    ).toBe(true);
  });
});
