import { isNewInboxThreadRecordPageOpenAtPathname } from '@/inbox/utils/isNewInboxThreadRecordPageOpenAtPathname';

describe('isNewInboxThreadRecordPageOpenAtPathname', () => {
  it.each([
    ['/object/inboxThread/new', true],
    ['/object/inboxThread/new/split/object/company/acme', true],
    ['/objects/companies/split/object/inboxThread/new', true],
    ['/objects/companies/split/object/inboxThread/saved-thread', false],
    ['/inbox/new', false],
  ])('%s: %s', (pathname, isOpen) => {
    expect(isNewInboxThreadRecordPageOpenAtPathname(pathname)).toBe(isOpen);
  });
});
