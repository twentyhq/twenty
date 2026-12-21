import { createPanePageHistoryEntry } from '@/pane-page/testing/createPanePageHistoryEntry';
import { getSplitViewOriginListObjectNamePlural } from '@/pane-page/utils/getSplitViewOriginListObjectNamePlural';

describe('getSplitViewOriginListObjectNamePlural', () => {
  it('finds the list for the current split after navigating in either pane and going back', () => {
    const entries = [
      '/objects/people/split/object/company/acme',
      '/object/company/acme/split/object/person/jane',
      '/object/company/globex/split/object/person/jane',
      '/object/company/globex/split/object/person/john',
      '/objects/companies/split/object/person/john',
      '/object/person/john/split/object/company/acme',
    ].map(createPanePageHistoryEntry);

    expect(
      getSplitViewOriginListObjectNamePlural({ entries, currentEntryIndex: 3 }),
    ).toBe('people');
    expect(
      getSplitViewOriginListObjectNamePlural({ entries, currentEntryIndex: 5 }),
    ).toBe('companies');
  });

  it.each([
    {
      action: 'closing and reopening the split',
      paths: [
        '/object/company/acme',
        '/object/company/acme/split/object/person/jane',
      ],
    },
    {
      action: 'opening two unrelated records',
      paths: ['/object/company/globex/split/object/person/jane'],
    },
  ])('does not reuse the list after $action', ({ paths }) => {
    const entries = ['/objects/people/split/object/company/acme', ...paths].map(
      createPanePageHistoryEntry,
    );

    expect(
      getSplitViewOriginListObjectNamePlural({
        entries,
        currentEntryIndex: entries.length - 1,
      }),
    ).toBeUndefined();
  });
});
