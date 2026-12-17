import { resolvePath } from 'react-router-dom';

import { getInboxLocation } from '@/app/routing/utils/getInboxLocation';

describe('getInboxLocation', () => {
  it('uses the focused pane when two inbox views are open', () => {
    const location = resolvePath(
      '/objects/inboxThreads/split/objects/inboxThreads?viewId=personal&split.query.viewId=channel',
    );

    expect(
      getInboxLocation({ location, focusedPanePosition: 'second' })?.search,
    ).toBe('?viewId=channel');
  });

  it.each(['/object/inboxThread/thread-id', '/inbox/new'])(
    'keeps the inbox view when %s is focused',
    (path) => {
      const location = resolvePath(
        `/objects/inboxThreads/split${path}?viewId=channel`,
      );

      expect(
        getInboxLocation({ location, focusedPanePosition: 'second' }),
      ).toEqual(resolvePath('/objects/inboxThreads?viewId=channel'));
    },
  );

  it('does not use a view from an unrelated list', () => {
    const location = resolvePath(
      '/objects/people/split/object/inboxThread/thread-id?viewId=people',
    );

    expect(
      getInboxLocation({ location, focusedPanePosition: 'first' }),
    ).toBeUndefined();
    expect(
      getInboxLocation({ location, focusedPanePosition: 'second' })?.search,
    ).toBe('');
  });
});
