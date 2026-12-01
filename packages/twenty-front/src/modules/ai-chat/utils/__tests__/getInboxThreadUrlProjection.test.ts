import { getInboxThreadUrlProjection } from '@/ai-chat/utils/getInboxThreadUrlProjection';

const THREAD_ID = '6f0ea0a8-0d6f-4b0f-9c54-0d2b8a1f4c11';
const PREVIOUS_THREAD_ID = '1b6e9b8a-2f0e-4f7a-8a65-3c1f1f0b2a77';
const INBOX_RECORD_ROUTE_OBJECT_NAMES = {
  nameSingular: 'inboxThread',
  namePlural: 'inboxThreads',
};

describe('getInboxThreadUrlProjection', () => {
  it.each([
    {
      title: 'pushes the thread route from the thread index with its view',
      pathname: '/objects/inboxThreads',
      search: '?viewId=view-1',
      isNewChat: false,
      expectedProjection: {
        inboxThreadPath: `/objects/inboxThreads/split/object/inboxThread/${THREAD_ID}?viewId=view-1`,
        shouldReplace: false,
      },
    },
    {
      title: 'replaces an open thread route with the new chat route',
      pathname: `/objects/inboxThreads/split/object/inboxThread/${PREVIOUS_THREAD_ID}`,
      search: '',
      isNewChat: true,
      expectedProjection: {
        inboxThreadPath: '/objects/inboxThreads/split/object/inboxThread/new',
        shouldReplace: true,
      },
    },
    {
      title: 'stays on the old inbox route while it is on screen',
      pathname: `/inbox/${PREVIOUS_THREAD_ID}`,
      search: '?viewId=view-1',
      isNewChat: false,
      expectedProjection: {
        inboxThreadPath: `/inbox/${THREAD_ID}`,
        shouldReplace: true,
      },
    },
  ])('$title', ({ pathname, search, isNewChat, expectedProjection }) => {
    expect(
      getInboxThreadUrlProjection({
        pathname,
        search,
        threadId: THREAD_ID,
        isNewChat,
        inboxRecordRouteObjectNames: INBOX_RECORD_ROUTE_OBJECT_NAMES,
      }),
    ).toEqual(expectedProjection);
  });

  it('returns null outside the inbox', () => {
    expect(
      getInboxThreadUrlProjection({
        pathname: '/objects/companies',
        search: '',
        threadId: THREAD_ID,
        isNewChat: false,
        inboxRecordRouteObjectNames: INBOX_RECORD_ROUTE_OBJECT_NAMES,
      }),
    ).toBeNull();
  });
});
