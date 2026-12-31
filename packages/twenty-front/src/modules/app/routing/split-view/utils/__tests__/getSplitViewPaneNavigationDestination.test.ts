import { resolvePath, type To } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { getSplitViewPaneNavigationDestination } from '@/app/routing/split-view/utils/getSplitViewPaneNavigationDestination';
import { type PanePosition } from '@/pane-page/types/PanePosition';

const routeObjects = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
  { path: AppPath.WorkflowIndexPage },
  { path: AppPath.WorkflowCoreShowPage },
];

type PaneNavigation = {
  splitViewPath: string;
  sourcePanePosition: PanePosition;
  to: To;
  shouldStayInPane?: boolean;
};

const getPaneNavigationResult = ({
  splitViewPath,
  sourcePanePosition,
  to,
  shouldStayInPane,
}: PaneNavigation) => {
  const paneLocations = parseSplitViewPaneLocationsFromPath(
    new URL(splitViewPath, 'https://example.com'),
  );
  assertIsDefinedOrThrow(paneLocations);

  return getSplitViewPaneNavigationDestination({
    routeObjects,
    sourcePanePosition,
    paneLocations,
    destinationLocation: resolvePath(to),
    shouldStayInPane,
  });
};

const navigateFromPane = (paneNavigation: PaneNavigation) =>
  getPaneNavigationResult(paneNavigation).splitViewPath;

describe('getSplitViewPaneNavigationDestination', () => {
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

  it.each([
    {
      to: '/workflow/onboarding',
      expectedPath: '/workflow/onboarding/split/object/company/acme',
    },
    {
      to: '/object/company/globex',
      expectedPath: '/object/company/globex/split/object/company/acme',
    },
    { to: '/settings/profile', expectedPath: null },
  ])(
    'keeps a navigation to $to from a first pane that is not a list or a record in that pane',
    ({ to, expectedPath }) => {
      expect(
        getPaneNavigationResult({
          splitViewPath: '/workflows/split/object/company/acme',
          sourcePanePosition: 'first',
          to,
        }),
      ).toEqual({
        splitViewPath: expectedPath,
        destinationPanePosition: 'first',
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

  it.each([
    {
      name: 'the second pane for a page clicked in the first pane',
      sourcePanePosition: 'first' as const,
      to: '/object/company/acme',
      destinationPanePosition: 'second',
    },
    {
      name: 'the first pane for a navigation to the same page',
      sourcePanePosition: 'first' as const,
      to: '/objects/companies',
      destinationPanePosition: 'first',
    },
  ])(
    'opens the destination in $name',
    ({ sourcePanePosition, to, destinationPanePosition }) => {
      expect(
        getPaneNavigationResult({
          splitViewPath: '/objects/companies/split/object/company/acme',
          sourcePanePosition,
          to,
        }).destinationPanePosition,
      ).toBe(destinationPanePosition);
    },
  );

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
