import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { OUTPUT_DIR } from 'twenty-shared/application';
import { describe, expect, it } from 'vitest';

import { getFrontComponentToolCallApprovalUsage } from '@/app/bundles/get-front-component-tool-call-approval-usage';

const CARD_PATH = 'src/card.tsx';

const getCardUsage = async (sourceFiles: Record<string, string>) => {
  const appPath = await mkdtemp(join(tmpdir(), 'tool-card-usage-'));

  try {
    const snapshotFiles = {
      'tsconfig.json': JSON.stringify({
        compilerOptions: { jsx: 'react-jsx', paths: { 'src/*': ['./src/*'] } },
      }),
      ...sourceFiles,
    };

    for (const [filePath, fileContent] of Object.entries(snapshotFiles)) {
      const absolutePath = join(appPath, OUTPUT_DIR, filePath);

      await mkdir(dirname(absolutePath), { recursive: true });
      await writeFile(absolutePath, fileContent);
    }

    const usage = await getFrontComponentToolCallApprovalUsage({
      appPath,
      outputDir: OUTPUT_DIR,
      manifest: {
        logicFunctions: [
          {
            toolTriggerSettings: {
              frontComponentUniversalIdentifier: 'card-id',
            },
          },
        ],
        frontComponents: [
          { universalIdentifier: 'card-id', sourceComponentPath: CARD_PATH },
        ],
      },
    });

    return usage.get(CARD_PATH);
  } finally {
    await rm(appPath, { recursive: true, force: true });
  }
};

describe('getFrontComponentToolCallApprovalUsage', () => {
  describe('ApprovalCard', () => {
    it.each<[string, Record<string, string>]>([
      [
        'a card rendered in JSX',
        {
          [CARD_PATH]: `import { ApprovalCard } from 'twenty-ui/components/feedback';
            export const Card = () => <ApprovalCard title="Book" />;`,
        },
      ],
      [
        'an aliased card',
        {
          [CARD_PATH]: `import { ApprovalCard as Approval } from 'twenty-ui/components/feedback';
            export const Card = () => <Approval title="Book" />;`,
        },
      ],
      [
        'a card from the package root',
        {
          [CARD_PATH]: `import { ApprovalCard } from 'twenty-ui';
            export const Card = () => <ApprovalCard title="Book" />;`,
        },
      ],
      [
        'a card from a namespace import',
        {
          [CARD_PATH]: `import * as Feedback from 'twenty-ui/components/feedback';
            export const Card = () => <Feedback.ApprovalCard title="Book" />;`,
        },
      ],
      [
        'a card destructured from a namespace import',
        {
          [CARD_PATH]: `import * as Feedback from 'twenty-ui/components/feedback';
            const { ApprovalCard } = Feedback;
            export const Card = () => <ApprovalCard title="Book" />;`,
        },
      ],
      [
        'a memoized card',
        {
          [CARD_PATH]: `import { memo } from 'react';
            import { ApprovalCard } from 'twenty-ui/components/feedback';
            const MemoizedCard = memo(ApprovalCard);
            export const Card = () => <MemoizedCard title="Book" />;`,
        },
      ],
      [
        'a card picked from a component map',
        {
          [CARD_PATH]: `import { ApprovalCard } from 'twenty-ui/components/feedback';
            const CARDS = { approval: ApprovalCard };
            export const Card = ({ kind }) => { const Picked = CARDS[kind]; return <Picked title="Book" />; };`,
        },
      ],
      [
        'a card rendered by a component of another file',
        {
          [CARD_PATH]: `import { BookingCard } from './booking-card';
            export const Card = () => <BookingCard />;`,
          'src/booking-card.tsx': `import { ApprovalCard } from 'twenty-ui/components/feedback';
            export const BookingCard = () => <ApprovalCard title="Book" />;`,
        },
      ],
      [
        'a card renamed by two local barrels in a row',
        {
          [CARD_PATH]: `import { BookingCard } from './cards';
            export const Card = () => <BookingCard title="Book" />;`,
          'src/cards.ts': `export { BaseCard as BookingCard } from './ui';`,
          'src/ui.ts': `export { ApprovalCard as BaseCard } from 'twenty-ui/components/feedback';`,
        },
      ],
      [
        'a card exported by a local barrel above its import',
        {
          [CARD_PATH]: `import { ApprovalCard } from './ui';
            export const Card = () => <ApprovalCard title="Book" />;`,
          'src/ui.ts': `export { ApprovalCard };
            import { ApprovalCard } from 'twenty-ui/components/feedback';`,
        },
      ],
      [
        'a card re-exported as the default of a local barrel',
        {
          [CARD_PATH]: `import BookingCard from './ui';
            export const Card = () => <BookingCard title="Book" />;`,
          'src/ui.ts': `export { ApprovalCard as default } from 'twenty-ui/components/feedback';`,
        },
      ],
      [
        'a card from a local barrel exporting the whole module, imported through the src alias',
        {
          [CARD_PATH]: `import * as Ui from 'src/ui';
            export const Card = () => <Ui.ApprovalCard title="Book" />;`,
          'src/ui/index.ts': `export * from 'twenty-ui/components/feedback';`,
        },
      ],
      [
        'a card from two local barrels exporting the whole module in a row',
        {
          [CARD_PATH]: `import { ApprovalCard } from './cards';
            export const Card = () => <ApprovalCard title="Book" />;`,
          'src/cards.ts': `export * from './ui';`,
          'src/ui.ts': `export * from 'twenty-ui/components/feedback';`,
        },
      ],
      [
        'a card namespace imported then exported by a local barrel',
        {
          [CARD_PATH]: `import { Feedback } from './ui';
            export const Card = () => <Feedback.ApprovalCard title="Book" />;`,
          'src/ui.ts': `import * as Feedback from 'twenty-ui/components/feedback';
            export { Feedback };`,
        },
      ],
      [
        'a card reached through a namespace of a local barrel exporting a namespace',
        {
          [CARD_PATH]: `import * as Ui from './ui';
            export const Card = () => <Ui.Feedback.ApprovalCard title="Book" />;`,
          'src/ui.ts': `export * as Feedback from 'twenty-ui/components/feedback';`,
        },
      ],
    ])('accepts %s', async (_case, sourceFiles) => {
      expect((await getCardUsage(sourceFiles))?.usesApprovalCard).toBe(true);
    });

    it.each<[string, Record<string, string>]>([
      [
        'an import that is never used',
        {
          [CARD_PATH]: `import { ApprovalCard } from 'twenty-ui/components/feedback';
            export const Card = () => <div />;`,
        },
      ],
      [
        'an import used only as a type',
        {
          [CARD_PATH]: `import { ApprovalCard } from 'twenty-ui/components/feedback';
            export type CardProps = Parameters<typeof ApprovalCard>[0];
            export const Card = () => <div />;`,
        },
      ],
      [
        'a card rendered only by a component nothing uses',
        {
          [CARD_PATH]: `import { ApprovalCard } from 'twenty-ui/components/feedback';
            const UnusedCard = () => <ApprovalCard title="Book" />;
            export const Card = () => <div />;`,
        },
      ],
      [
        'a prop or a key of the same name',
        {
          [CARD_PATH]: `import { ApprovalCard } from 'twenty-ui/components/feedback';
            export const Card = (props) => <div data-card={props.ApprovalCard} title={{ ApprovalCard: 'Book' }.ApprovalCard} />;`,
        },
      ],
      [
        'a namespace import that never reaches the card',
        {
          [CARD_PATH]: `import * as Feedback from 'twenty-ui/components/feedback';
            export const Card = () => <Feedback.Callout title="ApprovalCard" />;`,
        },
      ],
      [
        'a local barrel whose card is never imported',
        {
          [CARD_PATH]: `import { Callout } from './ui';
            export const Card = () => <Callout title="Book" />;`,
          'src/ui.ts': `export * from 'twenty-ui/components/feedback';`,
        },
      ],
      [
        'two local barrels exporting the whole module whose card is never imported',
        {
          [CARD_PATH]: `import { Callout } from './cards';
            export const Card = () => <Callout title="Book" />;`,
          'src/cards.ts': `export * from './ui';`,
          'src/ui.ts': `export * from 'twenty-ui/components/feedback';`,
        },
      ],
      [
        'a local card of the same name next to a barrel re-exporting the real one',
        {
          [CARD_PATH]: `import { ApprovalCard } from './approval-card';
            import { BookingCard } from './ui';
            export const Card = () => <ApprovalCard />;`,
          'src/approval-card.tsx': `export const ApprovalCard = () => <div />;`,
          'src/ui.ts': `export { ApprovalCard as BookingCard } from 'twenty-ui/components/feedback';`,
        },
      ],
      [
        'an unrelated default import next to a barrel re-exporting the card as default',
        {
          [CARD_PATH]: `import clsx from 'clsx';
            import BookingCard from './ui';
            export const Card = () => <div className={clsx('card')} />;`,
          'src/ui.ts': `export { ApprovalCard as default } from 'twenty-ui/components/feedback';`,
        },
      ],
    ])('rejects %s', async (_case, sourceFiles) => {
      expect((await getCardUsage(sourceFiles))?.usesApprovalCard).toBe(false);
    });
  });

  describe('useToolCallApproval', () => {
    it.each<[string, string]>([
      [
        'a called hook',
        `import { useToolCallApproval } from 'twenty-sdk/front-component';
          export const Card = () => { const { approve } = useToolCallApproval(); return <button onClick={approve} />; };`,
      ],
      [
        'a hook from a namespace import',
        `import * as Sdk from 'twenty-sdk/front-component';
          export const Card = () => { Sdk.useToolCallApproval(); return null; };`,
      ],
    ])('accepts %s', async (_case, cardSource) => {
      expect(
        (await getCardUsage({ [CARD_PATH]: cardSource }))?.usesToolCallApproval,
      ).toBe(true);
    });

    it.each<[string, string]>([
      [
        'an import that is never used',
        `import { useToolCallApproval } from 'twenty-sdk/front-component';
          export const Card = () => null;`,
      ],
      [
        'a hook of the same name from another module',
        `import { useToolCallApproval } from './use-tool-call-approval';
          export const Card = () => { useToolCallApproval(); return null; };`,
      ],
    ])('rejects %s', async (_case, cardSource) => {
      expect(
        (
          await getCardUsage({
            [CARD_PATH]: cardSource,
            'src/use-tool-call-approval.ts': `export const useToolCallApproval = () => null;`,
          })
        )?.usesToolCallApproval,
      ).toBe(false);
    });
  });

  it('bundles local styles and assets without failing', async () => {
    expect(
      await getCardUsage({
        [CARD_PATH]: `import './card.css';
          import logo from './logo.svg';
          import { ApprovalCard } from 'twenty-ui/components/feedback';
          import { useToolCallApproval } from 'twenty-sdk/front-component';
          export const Card = () => { useToolCallApproval(); return <ApprovalCard title={logo} />; };`,
        'src/card.css': '.card { color: red; }',
        'src/logo.svg': '<svg />',
      }),
    ).toEqual({ usesToolCallApproval: true, usesApprovalCard: true });
  });

  describe('files the source copy leaves out', () => {
    it.each<[string, string]>([
      ['a file outside the app', `import { title } from '../../shared/title';`],
      ['a text file', `import title from './title.txt';`],
      ['a file in a dot folder', `import { title } from './.generated/title';`],
    ])('reads a card that imports %s', async (_case, missingImport) => {
      expect(
        await getCardUsage({
          [CARD_PATH]: `${missingImport}
            import { ApprovalCard } from 'twenty-ui/components/feedback';
            import { useToolCallApproval } from 'twenty-sdk/front-component';
            export const Card = () => { useToolCallApproval(); return <ApprovalCard title={title} />; };`,
        }),
      ).toEqual({ usesToolCallApproval: true, usesApprovalCard: true });
    });

    it('rejects a card rendered only by such a file', async () => {
      expect(
        await getCardUsage({
          [CARD_PATH]: `import { useToolCallApproval } from 'twenty-sdk/front-component';
            import { BookingApproval } from '../../shared/booking-approval';
            export const Card = () => { const { approve } = useToolCallApproval(); return <BookingApproval onApprove={approve} />; };`,
        }),
      ).toEqual({ usesToolCallApproval: true, usesApprovalCard: false });
    });
  });
});
