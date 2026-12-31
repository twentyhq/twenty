import { shouldOpenRecordInSecondPane } from '@/object-record/record-index/utils/shouldOpenRecordInSecondPane';
import { OpenRecordIn } from 'twenty-shared/types';

const shouldOpen = (
  overrides: Partial<Parameters<typeof shouldOpenRecordInSecondPane>[0]>,
) =>
  shouldOpenRecordInSecondPane({
    openRecordIn: OpenRecordIn.SPLIT_VIEW,
    isLayoutCustomizationModeEnabled: false,
    sourcePanePosition: 'first',
    sourcePaneLocation: { pathname: '/page/layout-id' },
    destinationPath: '/object/person/person-id',
    ...overrides,
  });

describe('shouldOpenRecordInSecondPane', () => {
  it('opens a split view record on the right of the first pane', () => {
    expect(shouldOpen({})).toBe(true);
  });

  it('leaves a record opened from the second pane to the pane navigation rules', () => {
    expect(shouldOpen({ sourcePanePosition: 'second' })).toBe(false);
  });

  it('does not open beside itself a record the first pane already shows', () => {
    expect(
      shouldOpen({
        sourcePaneLocation: { pathname: '/object/person/person-id' },
        destinationPath: '/object/person/person-id#timeline',
      }),
    ).toBe(false);
  });

  it.each([OpenRecordIn.RECORD_PAGE, OpenRecordIn.SIDE_PANEL])(
    'does not open the second pane for a record that opens in %s',
    (openRecordIn) => {
      expect(shouldOpen({ openRecordIn })).toBe(false);
    },
  );

  it('does not open the second pane while the layout is being customized', () => {
    expect(shouldOpen({ isLayoutCustomizationModeEnabled: true })).toBe(false);
  });
});
