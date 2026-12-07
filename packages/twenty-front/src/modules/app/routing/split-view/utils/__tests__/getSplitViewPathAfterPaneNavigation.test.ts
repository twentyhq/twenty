import { resolvePath, type To } from 'react-router-dom';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { getSplitViewPathAfterPaneNavigation } from '@/app/routing/split-view/utils/getSplitViewPathAfterPaneNavigation';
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

  return getSplitViewPathAfterPaneNavigation({
    sourcePanePosition,
    paneLocations,
    destinationLocation: resolvePath(to),
    shouldStayInPane,
  });
};

describe('getSplitViewPathAfterPaneNavigation', () => {
  it('opens a page clicked in the first pane in the second pane', () => {
    expect(
      navigateFromPane({
        splitViewPath:
          '/objects/companies/split/object/company/acme?viewId=customers',
        sourcePanePosition: 'first',
        to: '/object/company/globex',
      }),
    ).toBe('/objects/companies/split/object/company/globex?viewId=customers');
  });

  it('moves the second pane page to the first pane when the first pane is a list', () => {
    expect(
      navigateFromPane({
        splitViewPath:
          '/objects/companies/split/object/company/acme?viewId=customers&split.query.tab=notes',
        sourcePanePosition: 'second',
        to: '/object/person/jane',
      }),
    ).toBe('/object/company/acme/split/object/person/jane?tab=notes');
  });

  it('keeps the first pane when it is a record', () => {
    expect(
      navigateFromPane({
        splitViewPath: '/object/company/acme/split/object/person/jane',
        sourcePanePosition: 'second',
        to: '/object/person/john',
      }),
    ).toBe('/object/company/acme/split/object/person/john');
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
      ).toBe(to);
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
    ).toBe('/objects/companies/split/object/company/acme?viewId=prospects');
  });

  it('opens the first pane record in the second pane too', () => {
    expect(
      navigateFromPane({
        splitViewPath: '/object/company/acme/split/object/person/jane',
        sourcePanePosition: 'second',
        to: '/object/company/acme',
      }),
    ).toBe('/object/company/acme/split/object/company/acme');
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
