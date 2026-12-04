import { resolvePath, type To } from 'react-router-dom';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';
import { type PanePosition } from '@/pane-page/types/PanePosition';

const navigateFromPane = ({
  splitViewPath,
  sourcePanePosition,
  to,
  shouldStayInPane,
}: {
  splitViewPath: string;
  sourcePanePosition: PanePosition;
  to: To;
  shouldStayInPane?: boolean;
}) => {
  const paneLocations = parseSplitViewPaneLocationsFromPath(
    new URL(splitViewPath, 'https://example.com'),
  );
  assertIsDefinedOrThrow(paneLocations);

  return getSplitViewNavigation({
    sourcePanePosition,
    paneLocations,
    destinationLocation: resolvePath(to),
    shouldStayInPane,
  });
};

describe('getSplitViewNavigation', () => {
  it('opens a page clicked in the first pane in the second pane', () => {
    expect(
      navigateFromPane({
        splitViewPath:
          '/objects/companies/split/object/company/acme?viewId=customers',
        sourcePanePosition: 'first',
        to: '/object/company/globex',
      }),
    ).toEqual({
      to: '/objects/companies/split/object/company/globex?viewId=customers',
      destinationPanePosition: 'second',
      isSecondPanePageMovedToFirst: false,
    });
  });

  it('moves the second pane page to the first pane when the first pane is a list', () => {
    expect(
      navigateFromPane({
        splitViewPath:
          '/objects/companies/split/object/company/acme?viewId=customers&split.query.tab=notes',
        sourcePanePosition: 'second',
        to: '/object/person/jane',
      }),
    ).toEqual({
      to: '/object/company/acme/split/object/person/jane?tab=notes',
      destinationPanePosition: 'second',
      isSecondPanePageMovedToFirst: true,
    });
  });

  it('keeps the first pane when it is a record', () => {
    expect(
      navigateFromPane({
        splitViewPath: '/object/company/acme/split/object/person/jane',
        sourcePanePosition: 'second',
        to: '/object/person/john',
      }),
    ).toEqual({
      to: '/object/company/acme/split/object/person/john',
      destinationPanePosition: 'second',
      isSecondPanePageMovedToFirst: false,
    });
  });

  it.each([
    {
      sourcePanePosition: 'first' as const,
      splitViewPath: '/object/company/acme/split/object/person/jane',
      to: '/object/company/globex/split/object/person/jane',
    },
    {
      sourcePanePosition: 'second' as const,
      splitViewPath: '/objects/companies/split/object/company/acme',
      to: '/objects/companies/split/object/company/globex',
    },
  ])(
    'keeps previous and next in the $sourcePanePosition pane',
    ({ sourcePanePosition, splitViewPath, to }) => {
      expect(
        navigateFromPane({
          splitViewPath,
          sourcePanePosition,
          to: '/object/company/globex',
          shouldStayInPane: true,
        }),
      ).toEqual({
        to,
        destinationPanePosition: sourcePanePosition,
        isSecondPanePageMovedToFirst: false,
      });
    },
  );

  it('keeps a navigation to the same page in its pane', () => {
    expect(
      navigateFromPane({
        splitViewPath:
          '/objects/companies/split/object/company/acme?viewId=customers',
        sourcePanePosition: 'first',
        to: { pathname: '/objects/companies', search: '?viewId=prospects' },
      }),
    ).toEqual({
      to: '/objects/companies/split/object/company/acme?viewId=prospects',
      destinationPanePosition: 'first',
      isSecondPanePageMovedToFirst: false,
    });
  });

  it('opens the first pane record in the second pane too', () => {
    expect(
      navigateFromPane({
        splitViewPath: '/object/company/acme/split/object/person/jane',
        sourcePanePosition: 'second',
        to: '/object/company/acme',
      }),
    ).toEqual({
      to: '/object/company/acme/split/object/company/acme',
      destinationPanePosition: 'second',
      isSecondPanePageMovedToFirst: false,
    });
  });

  it('returns null for a destination that is not a pane page', () => {
    expect(
      navigateFromPane({
        splitViewPath: '/objects/companies/split/object/company/acme',
        sourcePanePosition: 'first',
        to: '/settings/profile',
      }),
    ).toBeNull();
  });
});
