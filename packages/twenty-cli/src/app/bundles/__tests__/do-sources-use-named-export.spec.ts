import { isString } from '@sniptt/guards';
import { describe, expect, it } from 'vitest';

import {
  doSourcesUseNamedExport,
  parseSource,
} from '@/app/bundles/do-sources-use-named-export';

const usesApprovalCard = (
  ...sources: (string | { filePath: string; fileContent: string })[]
) =>
  doSourcesUseNamedExport({
    sourceFiles: sources.map((source, index) =>
      parseSource(
        isString(source)
          ? { filePath: `file-${index}.tsx`, fileContent: source }
          : source,
      ),
    ),
    exportName: 'ApprovalCard',
    moduleSpecifiers: [
      'twenty-ui',
      'twenty-ui/components',
      'twenty-ui/components/feedback',
    ],
  });

const usesToolCallApproval = (fileContent: string) =>
  doSourcesUseNamedExport({
    sourceFiles: [parseSource({ filePath: 'card.tsx', fileContent })],
    exportName: 'useToolCallApproval',
    moduleSpecifiers: ['twenty-sdk/front-component'],
  });

describe('doSourcesUseNamedExport', () => {
  describe('a component', () => {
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
        'a card destructured from a namespace import',
        [
          `import * as Feedback from 'twenty-ui/components/feedback';
           const { ApprovalCard } = Feedback;
           export const Card = () => <ApprovalCard title="Book" />;`,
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
        'a card passed to a renamed createElement',
        [
          `import { createElement as h } from 'react';
           import { ApprovalCard } from 'twenty-ui/components/feedback';
           export const Card = () => h(ApprovalCard, { title: 'Book' });`,
        ],
      ],
      [
        'a styled card',
        [
          `import { styled } from '@linaria/react';
           import { ApprovalCard } from 'twenty-ui/components/feedback';
           const StyledCard = styled(ApprovalCard)\`margin: 0;\`;
           export const Card = () => <StyledCard title="Book" />;`,
        ],
      ],
      [
        'a memoized card',
        [
          `import { memo } from 'react';
           import { ApprovalCard } from 'twenty-ui/components/feedback';
           const MemoizedCard = memo(ApprovalCard);
           export const Card = () => <MemoizedCard title="Book" />;`,
        ],
      ],
      [
        'a card renamed by a local constant',
        [
          `import { ApprovalCard } from 'twenty-ui/components/feedback';
           const BookingCard = ApprovalCard;
           export const Card = () => <BookingCard title="Book" />;`,
        ],
      ],
      [
        'a card picked from a component map',
        [
          `import { ApprovalCard } from 'twenty-ui/components/feedback';
           const CARDS = { approval: ApprovalCard };
           export const Card = ({ kind }) => { const Picked = CARDS[kind]; return <Picked title="Book" />; };`,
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
        'a card renamed by two local barrels in a row',
        [
          `import { BookingCard } from './cards';
           export const Card = () => <BookingCard title="Book" />;`,
          `export { BaseCard as BookingCard } from './ui';`,
          `export { ApprovalCard as BaseCard } from 'twenty-ui/components/feedback';`,
        ],
      ],
      [
        'a card exported by a local barrel above its import',
        [
          `export { ApprovalCard };
           import { ApprovalCard } from 'twenty-ui/components/feedback';`,
          `import { ApprovalCard } from './ui';
           export const Card = () => <ApprovalCard title="Book" />;`,
        ],
      ],
      [
        'a card from a local barrel exporting the whole module',
        [
          {
            filePath: 'src/ui.ts',
            fileContent: `export * from 'twenty-ui/components/feedback';`,
          },
          {
            filePath: 'src/card.tsx',
            fileContent: `import * as Ui from './ui';
              export const Card = () => <Ui.ApprovalCard title="Book" />;`,
          },
        ],
      ],
      [
        'a card from a local barrel namespace imported through the src alias',
        [
          {
            filePath: 'src/ui/index.ts',
            fileContent: `export * from 'twenty-ui/components/feedback';`,
          },
          {
            filePath: 'src/front-components/card.tsx',
            fileContent: `import * as Ui from 'src/ui';
              export const Card = () => <Ui.ApprovalCard title="Book" />;`,
          },
        ],
      ],
      [
        'a card namespace imported then exported by a local barrel',
        [
          `import * as Feedback from 'twenty-ui/components/feedback';
           export { Feedback };`,
          `import { Feedback } from './ui';
           export const Card = () => <Feedback.ApprovalCard title="Book" />;`,
        ],
      ],
      [
        'a card from a local barrel exporting the module as a namespace',
        [
          `export * as Feedback from 'twenty-ui/components/feedback';`,
          `import { Feedback } from './ui';
           export const Card = () => <Feedback.ApprovalCard title="Book" />;`,
        ],
      ],
      [
        'a card re-exported as the default of a local barrel',
        [
          `export { ApprovalCard as default } from 'twenty-ui/components/feedback';`,
          `import BookingCard from './ui';
           export const Card = () => <BookingCard title="Book" />;`,
        ],
      ],
      [
        'a card default-imported by a local barrel that renames it',
        [
          `import { BookingCard } from './cards';
           export const Card = () => <BookingCard title="Book" />;`,
          `import BaseCard from './ui';
           export { BaseCard as BookingCard };`,
          `import { ApprovalCard } from 'twenty-ui/components/feedback';
           export { ApprovalCard as default };`,
        ],
      ],
    ])('accepts %s', (_case, sources) => {
      expect(usesApprovalCard(...sources)).toBe(true);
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
        'a type-only import',
        [
          `import { type ApprovalCard } from 'twenty-ui/components/feedback';
           export type CardProps = Parameters<typeof ApprovalCard>[0];`,
        ],
      ],
      [
        'an import used only as a type',
        [
          `import { ApprovalCard } from 'twenty-ui/components/feedback';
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
        'a prop or a key of the same name',
        [
          `import { ApprovalCard } from 'twenty-ui/components/feedback';
           export const Card = (props) => <Row ApprovalCard={props.ApprovalCard} labels={{ ApprovalCard: 'Book' }} />;`,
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
        'a local barrel whose card is never imported',
        [
          `export * from 'twenty-ui/components/feedback';`,
          `import { Callout } from './ui';
           export const Card = () => <Callout title="Book" />;`,
        ],
      ],
      [
        'a default import from a local barrel that re-exports the card under another name',
        [
          `export { ApprovalCard as BookingCard } from 'twenty-ui/components/feedback';`,
          `import Card from './card';
           export const Approval = () => <Card title="Book" />;`,
        ],
      ],
      [
        'a namespace of another package next to a local barrel',
        [
          {
            filePath: 'src/ui.ts',
            fileContent: `export { ApprovalCard } from 'twenty-ui/components/feedback';`,
          },
          {
            filePath: 'src/card.tsx',
            fileContent: `import * as Lodash from 'lodash';
              export const Card = () => <Row items={Lodash} />;`,
          },
        ],
      ],
      [
        'files that never mention the card',
        [`export const Card = () => null;`],
      ],
    ])('rejects %s', (_case, sources) => {
      expect(usesApprovalCard(...sources)).toBe(false);
    });

    it('reads a plain TypeScript file', () => {
      expect(
        usesApprovalCard({
          filePath: 'card.ts',
          fileContent: `import { createElement } from 'react';
            import { ApprovalCard } from 'twenty-ui/components/feedback';
            export const card = <TProps,>(props: TProps) => createElement(ApprovalCard, props);`,
        }),
      ).toBe(true);
    });
  });

  describe('a hook', () => {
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
        'a hook renamed by a local constant',
        `import { useToolCallApproval } from 'twenty-sdk/front-component';
         const useApproval = useToolCallApproval;
         export const Card = () => { useApproval(); return null; };`,
      ],
      [
        'a hook from a namespace import',
        `import * as Sdk from 'twenty-sdk/front-component';
         export const Card = () => { Sdk.useToolCallApproval(); return null; };`,
      ],
      [
        'a hook kept in an object',
        `import { useToolCallApproval } from 'twenty-sdk/front-component';
         const hooks = { useToolCallApproval };
         export const Card = () => { hooks.useToolCallApproval(); return null; };`,
      ],
    ])('accepts %s', (_case, fileContent) => {
      expect(usesToolCallApproval(fileContent)).toBe(true);
    });

    it.each([
      [
        'an import that is never used',
        `import { useToolCallApproval } from 'twenty-sdk/front-component';
         export const Card = () => null;`,
      ],
      [
        'a type-only import',
        `import { type useToolCallApproval } from 'twenty-sdk/front-component';
         export type Approval = ReturnType<typeof useToolCallApproval>;`,
      ],
      [
        'a hook of the same name from another module',
        `import { useToolCallApproval } from './use-tool-call-approval';
         export const Card = () => { useToolCallApproval(); return null; };`,
      ],
    ])('rejects %s', (_case, fileContent) => {
      expect(usesToolCallApproval(fileContent)).toBe(false);
    });
  });
});
