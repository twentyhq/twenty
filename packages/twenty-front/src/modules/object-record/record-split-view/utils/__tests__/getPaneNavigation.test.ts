import { getPaneNavigation } from '@/object-record/record-split-view/utils/getPaneNavigation';

const SPLIT_VIEW_LOCATION = {
  pathname: '/objects/companies/split/object/company/acme',
  search: '',
  hash: '',
};

describe('getPaneNavigation', () => {
  it('applies the pane rules to a navigation started in a pane', () => {
    expect(
      getPaneNavigation({
        currentLocation: SPLIT_VIEW_LOCATION,
        to: '/object/person/jane',
        sourcePanePosition: 'second',
        shouldStayInPane: undefined,
      }),
    ).toEqual({
      to: '/object/company/acme/split/object/person/jane',
      destinationPanePosition: 'second',
      isSecondPanePageMovedToFirst: true,
    });
  });

  it.each([
    { name: 'started outside the panes', sourcePanePosition: undefined },
    { name: 'leaving the pane pages', sourcePanePosition: 'first' as const },
  ])(
    'navigates the whole window for a navigation $name',
    ({ sourcePanePosition }) => {
      expect(
        getPaneNavigation({
          currentLocation: SPLIT_VIEW_LOCATION,
          to: '/settings/profile',
          sourcePanePosition,
          shouldStayInPane: undefined,
        }),
      ).toEqual({
        to: '/settings/profile',
        destinationPanePosition: 'first',
        isSecondPanePageMovedToFirst: false,
      });
    },
  );

  it('targets the second pane page of a destination that is a split view', () => {
    expect(
      getPaneNavigation({
        currentLocation: {
          pathname: '/objects/companies',
          search: '',
          hash: '',
        },
        to: '/objects/companies/split/object/company/acme',
        sourcePanePosition: undefined,
        shouldStayInPane: undefined,
      }),
    ).toEqual({
      to: '/objects/companies/split/object/company/acme',
      destinationPanePosition: 'second',
      isSecondPanePageMovedToFirst: false,
    });
  });
});
