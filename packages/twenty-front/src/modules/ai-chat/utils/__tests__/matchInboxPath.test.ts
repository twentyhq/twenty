import { matchInboxPath } from '@/ai-chat/utils/matchInboxPath';

const THREAD_ID = '6f0ea0a8-0d6f-4b0f-9c54-0d2b8a1f4c11';
const INBOX_RECORD_ROUTE_OBJECT_NAMES = {
  nameSingular: 'inboxThread',
  namePlural: 'inboxThreads',
};

describe('matchInboxPath', () => {
  it.each([
    ['/inbox', { threadId: undefined, isRecordRoute: false }],
    [`/inbox/${THREAD_ID}`, { threadId: THREAD_ID, isRecordRoute: false }],
    ['/objects/inboxThreads', null],
    [`/objects/inboxThreads/split/object/inboxThread/${THREAD_ID}`, null],
    [`/object/inboxThread/${THREAD_ID}`, null],
  ])(
    'returns the expected match for %s without record route names',
    (pathname, expectedMatch) => {
      expect(
        matchInboxPath({ pathname, inboxRecordRouteObjectNames: null }),
      ).toEqual(expectedMatch);
    },
  );

  it.each([
    ['/objects/inboxThreads', { threadId: undefined, isRecordRoute: true }],
    [
      `/objects/inboxThreads/split/object/inboxThread/${THREAD_ID}`,
      { threadId: THREAD_ID, isRecordRoute: true },
    ],
    [
      `/object/inboxThread/${THREAD_ID}/split/objects/inboxThreads`,
      { threadId: THREAD_ID, isRecordRoute: true },
    ],
    [
      `/object/inboxThread/${THREAD_ID}`,
      { threadId: THREAD_ID, isRecordRoute: true },
    ],
    [`/inbox/${THREAD_ID}`, { threadId: THREAD_ID, isRecordRoute: false }],
    ['/objects/companies', null],
    [`/objects/companies/split/object/company/${THREAD_ID}`, null],
    [`/object/company/${THREAD_ID}`, null],
  ])(
    'returns the expected match for %s with record route names',
    (pathname, expectedMatch) => {
      expect(
        matchInboxPath({
          pathname,
          inboxRecordRouteObjectNames: INBOX_RECORD_ROUTE_OBJECT_NAMES,
        }),
      ).toEqual(expectedMatch);
    },
  );
});
