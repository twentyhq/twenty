import { describe, expect, it } from 'vitest';

import { doSourcesUseNamedExport } from '@/app/bundles/do-sources-use-named-export';

const rendersApprovalCard = (
  ...sources: (string | { filePath: string; fileContent: string })[]
) =>
  doSourcesUseNamedExport({
    sources: sources.map((source, index) =>
      typeof source === 'string'
        ? { filePath: `file-${index}.tsx`, fileContent: source }
        : source,
    ),
    exportName: 'ApprovalCard',
    moduleSpecifiers: [
      'twenty-ui',
      'twenty-ui/components',
      'twenty-ui/components/feedback',
    ],
    usage: 'render',
  });

const callsToolCallApproval = (fileContent: string) =>
  doSourcesUseNamedExport({
    sources: [{ filePath: 'card.tsx', fileContent }],
    exportName: 'useToolCallApproval',
    moduleSpecifiers: ['twenty-sdk/front-component'],
    usage: 'call',
  });

describe('doSourcesUseNamedExport', () => {
  describe('render', () => {
    it.each([
      [
        'a card rendered in JSX',
        [
          `import { ApprovalCard } from 'twenty-ui/components/feedback';
           export const Card = () => <ApprovalCard title="Book" />;`,
        ],
      ],
      [
        'an aliased card',
        [
          `import { ApprovalCard as Card } from 'twenty-ui/components/feedback';
           export const Approval = () => <Card title="Book">Intro call</Card>;`,
        ],
      ],
      [
        'a card from a namespace import',
        [
          `import * as Feedback from 'twenty-ui/components/feedback';
           export const Card = () => <Feedback.ApprovalCard title="Book" />;`,
        ],
      ],
      [
        'a card from the package root',
        [
          `import { ApprovalCard } from 'twenty-ui';
           export const Card = () => <ApprovalCard title="Book" />;`,
        ],
      ],
      [
        'a card passed to createElement',
        [
          `import { createElement } from 'react';
           import { ApprovalCard } from 'twenty-ui/components/feedback';
           export const Card = () => createElement(ApprovalCard, { title: 'Book' });`,
        ],
      ],
      [
        'a card rendered by a component of another file',
        [
          `import { BookingCard } from './booking-card';
           export const Card = () => <BookingCard />;`,
          `import { ApprovalCard } from 'twenty-ui/components/feedback';
           export const BookingCard = () => <ApprovalCard title="Book" />;`,
        ],
      ],
      [
        'a card re-exported by a local barrel',
        [
          `export { ApprovalCard as BookingCard } from 'twenty-ui/components/feedback';`,
          `import { BookingCard } from './ui';
           export const Card = () => <BookingCard title="Book" />;`,
        ],
      ],
      [
        'a card imported then exported by a local barrel',
        [
          `import { ApprovalCard } from 'twenty-ui/components/feedback';
           export { ApprovalCard };`,
          `import { ApprovalCard } from './ui';
           export const Card = () => <ApprovalCard title="Book" />;`,
        ],
      ],
      [
        'a card from a local barrel exporting the whole module',
        [
          `export * from 'twenty-ui/components/feedback';`,
          `import * as Ui from './ui';
           export const Card = () => <Ui.ApprovalCard title="Book" />;`,
        ],
      ],
    ])('accepts %s', (_case, sources) => {
      expect(rendersApprovalCard(...sources)).toBe(true);
    });

    it.each([
      [
        'an import that is never used',
        [
          `import { ApprovalCard } from 'twenty-ui/components/feedback';
           export const Card = () => <div />;`,
        ],
      ],
      [
        'a card referenced but never rendered',
        [
          `import { ApprovalCard } from 'twenty-ui/components/feedback';
           export const cards = [ApprovalCard];`,
        ],
      ],
      [
        'a type-only import',
        [
          `import { type ApprovalCard } from 'twenty-ui/components/feedback';
           export type CardProps = Parameters<typeof ApprovalCard>[0];`,
        ],
      ],
      [
        'a card of the same name from another module',
        [
          `import { ApprovalCard } from './approval-card';
           export const Card = () => <ApprovalCard />;`,
        ],
      ],
      [
        'another component of the feedback module',
        [
          `import { Callout } from 'twenty-ui/components/feedback';
           export const Card = () => <Callout title="ApprovalCard" />;`,
        ],
      ],
      [
        'a namespace import that never reaches the card',
        [
          `import * as Feedback from 'twenty-ui/components/feedback';
           export const Card = () => <Feedback.Callout title="ApprovalCard" />;`,
        ],
      ],
      [
        'a local barrel whose card is never rendered',
        [
          `export { ApprovalCard } from 'twenty-ui/components/feedback';`,
          `import { ApprovalCard } from './ui';
           export const Card = () => <div>{String(ApprovalCard)}</div>;`,
        ],
      ],
      [
        'files that never mention the card',
        [`export const Card = () => null;`],
      ],
    ])('rejects %s', (_case, sources) => {
      expect(rendersApprovalCard(...sources)).toBe(false);
    });

    it('reads a plain TypeScript file', () => {
      expect(
        rendersApprovalCard({
          filePath: 'card.ts',
          fileContent: `import { createElement } from 'react';
            import { ApprovalCard } from 'twenty-ui/components/feedback';
            export const card = <TProps,>(props: TProps) => createElement(ApprovalCard, props);`,
        }),
      ).toBe(true);
    });
  });

  describe('call', () => {
    it.each([
      [
        'a called hook',
        `import { useToolCallApproval } from 'twenty-sdk/front-component';
         export const Card = () => { const { approve } = useToolCallApproval(); return null; };`,
      ],
      [
        'an aliased hook',
        `import { useToolCallApproval as useApproval } from 'twenty-sdk/front-component';
         export const Card = () => { useApproval(); return null; };`,
      ],
      [
        'a hook from a namespace import',
        `import * as Sdk from 'twenty-sdk/front-component';
         export const Card = () => { Sdk.useToolCallApproval(); return null; };`,
      ],
    ])('accepts %s', (_case, fileContent) => {
      expect(callsToolCallApproval(fileContent)).toBe(true);
    });

    it.each([
      [
        'an import that is never used',
        `import { useToolCallApproval } from 'twenty-sdk/front-component';
         export const Card = () => null;`,
      ],
      [
        'a hook referenced but never called',
        `import { useToolCallApproval } from 'twenty-sdk/front-component';
         export const hooks = { useToolCallApproval };`,
      ],
      [
        'a type-only import',
        `import { type useToolCallApproval } from 'twenty-sdk/front-component';
         export type Approval = ReturnType<typeof useToolCallApproval>;`,
      ],
    ])('rejects %s', (_case, fileContent) => {
      expect(callsToolCallApproval(fileContent)).toBe(false);
    });
  });
});
