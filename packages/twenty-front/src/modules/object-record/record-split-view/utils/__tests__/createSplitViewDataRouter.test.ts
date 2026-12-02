import { createMemoryRouter } from 'react-router-dom';
import { createSplitViewDataRouter } from '@/object-record/record-split-view/utils/createSplitViewDataRouter';

it('forwards a data route query update with its options and delegates browser history traversal', async () => {
  const prepareNavigation = jest.fn().mockReturnValue({
    to: '/objects/companies/split/objects/people?viewId=mine&split.viewId=team',
    state: { source: 'list' },
  });
  const router = createMemoryRouter([{ path: '*' }]);
  const navigate = jest.spyOn(router, 'navigate').mockResolvedValue(undefined);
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
