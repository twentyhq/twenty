import { getSplitViewTrailPageNavigation } from '@/object-record/record-split-view/utils/getSplitViewTrailPageNavigation';

const PANE_LOCATIONS = {
  firstPaneLocation: { pathname: '/object/company/a', search: '', hash: '' },
  secondPaneLocation: {
    pathname: '/object/opportunity/d',
    search: '',
    hash: '',
  },
};
const SPLIT_VIEW_HISTORY_STATE = {
  initialListPath: '/objects/companies',
  secondPaneTrail: ['/object/person/b', '/object/note/c'],
};

describe('getSplitViewTrailPageNavigation', () => {
  it.each([
    {
      trailIndex: 0,
      expectedNavigation: {
        path: '/object/company/a/split/object/person/b',
        splitViewHistoryState: {
          initialListPath: '/objects/companies',
          secondPaneTrail: [],
        },
      },
    },
    {
      trailIndex: 1,
      expectedNavigation: {
        path: '/object/company/a/split/object/note/c',
        splitViewHistoryState: {
          initialListPath: '/objects/companies',
          secondPaneTrail: ['/object/person/b'],
        },
      },
    },
  ])(
    'opens crumb $trailIndex and drops the later ones',
    ({ trailIndex, expectedNavigation }) => {
      expect(
        getSplitViewTrailPageNavigation({
          paneLocations: PANE_LOCATIONS,
          splitViewHistoryState: SPLIT_VIEW_HISTORY_STATE,
          trailIndex,
        }),
      ).toEqual(expectedNavigation);
    },
  );
});
