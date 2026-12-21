import { describe, expect, it } from 'vitest';

import { definePageLayout, ruleExpression } from '@/sdk/define';

const makePageLayoutConfig = (
  headerCommandMenuItemUniversalIdentifiers?: string[],
) => ({
  universalIdentifier: '11111111-1111-4111-8111-111111111111',
  name: 'Post card record page',
  type: 'RECORD_PAGE' as const,
  tabs: [
    {
      universalIdentifier: '22222222-2222-4222-8222-222222222222',
      title: 'Preview',
      position: 0,
      widgets: [
        {
          universalIdentifier: '33333333-3333-4333-8333-333333333333',
          title: 'Post card preview',
          type: 'FRONT_COMPONENT' as const,
          configuration: {
            configurationType: 'FRONT_COMPONENT' as const,
            frontComponentUniversalIdentifier:
              '44444444-4444-4444-8444-444444444444',
            headerCommandMenuItemUniversalIdentifiers,
          },
        },
      ],
    },
  ],
});

describe('definePageLayout', () => {
  it('reports an invalid visibility rule on both a tab and its widget', () => {
    const config = makePageLayoutConfig();
    const [tab] = config.tabs;
    const conditionalAvailability = 'unknownVariable == "value"';

    const result = definePageLayout({
      ...config,
      tabs: [
        {
          ...tab,
          conditionalAvailability,
          widgets: tab.widgets.map((widget) => ({
            ...widget,
            conditionalAvailability,
          })),
        },
      ],
    });

    expect(result.success).toBe(false);
    expect(result.errors).toEqual([
      expect.stringContaining('pageLayoutTab "Preview"'),
      expect.stringContaining('pageLayoutWidget "Post card preview"'),
    ]);
  });

  it('writes ruleExpression visibility rules of a tab and its widget as text', () => {
    const { and, eq, everyEquals, field } = ruleExpression;
    const config = makePageLayoutConfig();
    const [tab] = config.tabs;

    const result = definePageLayout({
      ...config,
      tabs: [
        {
          ...tab,
          conditionalAvailability: and(
            eq(field('currentRecord.stage'), 'PROPOSAL'),
            eq(field('device'), 'DESKTOP'),
          ),
          widgets: tab.widgets.map((widget) => ({
            ...widget,
            conditionalAvailability: everyEquals(
              field('selectedRecords'),
              'stage',
              'PROPOSAL',
            ),
          })),
        },
      ],
    });

    expect(result.errors).toEqual([]);
    expect(result.config.tabs).toEqual([
      {
        ...tab,
        conditionalAvailability:
          '(currentRecord.stage == "PROPOSAL") and (device == "DESKTOP")',
        widgets: [
          {
            ...tab.widgets[0],
            conditionalAvailability:
              'everyEquals(selectedRecords, "stage", "PROPOSAL")',
          },
        ],
      },
    ]);
  });

  it('accepts widget header command menu item references', () => {
    const result = definePageLayout(
      makePageLayoutConfig([
        '55555555-5555-4555-8555-555555555555',
        '66666666-6666-4666-8666-666666666666',
      ]),
    );

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('rejects invalid and duplicate widget header command menu item references', () => {
    const result = definePageLayout(
      makePageLayoutConfig([
        'not-a-uuid',
        '55555555-5555-4555-8555-555555555555',
        '55555555-5555-4555-8555-555555555555',
      ]),
    );

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'PageLayoutWidget header command menu item universalIdentifier "not-a-uuid" must be a UUID',
    );
    expect(result.errors).toContain(
      'PageLayoutWidget header command menu item universalIdentifiers must be unique',
    );
  });

  it('accepts width on a standalone page', () => {
    const result = definePageLayout({
      ...makePageLayoutConfig(),
      type: 'STANDALONE_PAGE',
      width: 'NARROW',
    });

    expect(result.success).toBe(true);
  });

  it('rejects an unknown width', () => {
    const result = definePageLayout({
      ...makePageLayoutConfig(),
      type: 'STANDALONE_PAGE',
      width: 'FULLL' as 'FULL',
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'PageLayout width must be one of NARROW, WIDE, FULL',
    );
  });

  it('rejects width on other page layout types', () => {
    const result = definePageLayout({
      ...makePageLayoutConfig(),
      width: 'NARROW',
    });

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'PageLayout width is only supported on STANDALONE_PAGE',
    );
  });
});
