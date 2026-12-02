import { createMemoryRouter } from 'react-router-dom';

import { type PrepareSplitViewNavigation } from '@/object-record/record-split-view/types/PrepareSplitViewNavigation';
import { createSplitViewDataRouter } from '@/object-record/record-split-view/utils/createSplitViewDataRouter';
import { createSplitViewNavigator } from '@/object-record/record-split-view/utils/createSplitViewNavigator';
import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';

const prepareNavigation: PrepareSplitViewNavigation = (target) =>
  getSplitViewNavigation({
    ...target,
    pane: 'first',
    splitView: {
      paneLocations: {
        firstPaneLocation: {
          type: 'list',
          objectNamePlural: 'companies',
          pathname: '/objects/companies',
          search: '',
          hash: '',
        },
        secondPaneLocation: {
          type: 'list',
          objectNamePlural: 'people',
          pathname: '/objects/people',
          search: '?viewId=team',
          hash: '',
        },
      },
      splitViewHistoryState: {},
    },
  });

describe('split view router adapters', () => {
  it('rewrites push and replace while keeping the canonical link href', () => {
    const parentNavigator = {
      push: jest.fn(),
      replace: jest.fn(),
      go: jest.fn(),
      createHref: jest.fn().mockReturnValue('/object/company/a'),
    };
    const navigator = createSplitViewNavigator({
      navigator: parentNavigator,
      prepareNavigation,
    });
    const path = '/object/company/a';
    const state = { source: 'link' };
    const options = { preventScrollReset: true };

    expect(navigator.createHref(path)).toBe(path);

    navigator.push(path, state, options);
    expect(parentNavigator.push).toHaveBeenCalledWith(
      '/objects/companies/split/object/company/a',
      state,
      options,
    );

    navigator.replace('?viewId=mine', state, options);
    expect(parentNavigator.replace).toHaveBeenCalledWith(
      '/objects/companies/split/objects/people?viewId=mine&split.viewId=team',
      state,
      options,
    );
  });

  it('forwards a data route query update with its options and delegates browser history traversal', async () => {
    const router = createMemoryRouter([{ path: '*' }]);
    const navigate = jest
      .spyOn(router, 'navigate')
      .mockResolvedValue(undefined);
    const paneRouter = createSplitViewDataRouter({ router, prepareNavigation });
    const options = {
      fromRouteId: 'company-list',
      replace: true,
      state: { source: 'list' },
    };

    await paneRouter.navigate('?viewId=mine', options);
    expect(navigate).toHaveBeenLastCalledWith(
      '/objects/companies/split/objects/people?viewId=mine&split.viewId=team',
      options,
    );

    await paneRouter.navigate(-1);
    expect(navigate).toHaveBeenLastCalledWith(-1);

    router.dispose();
  });
});
