import { createSplitViewNavigator } from '@/object-record/record-split-view/utils/createSplitViewNavigator';

it('rewrites push and replace while keeping the canonical link href', () => {
  const prepareNavigation = jest
    .fn()
    .mockReturnValueOnce({
      to: '/objects/companies/split/object/company/a',
      state: { source: 'link' },
    })
    .mockReturnValueOnce({
      to: '/objects/companies/split/objects/people?viewId=mine&split.viewId=team',
      state: { source: 'link' },
    });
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
  expect(prepareNavigation).toHaveBeenCalledWith({ to: path, state });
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
