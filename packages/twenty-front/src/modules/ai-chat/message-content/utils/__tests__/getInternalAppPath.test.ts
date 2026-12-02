import { getInternalAppPath } from '@/ai-chat/message-content/utils/getInternalAppPath';

const APP_ORIGIN = 'https://acme.twenty.com';

describe('getInternalAppPath', () => {
  it.each([
    [
      'https://acme.twenty.com/objects/companies?viewId=1',
      '/objects/companies?viewId=1',
    ],
    [
      'https://acme.twenty.com/settings/applications#installed',
      '/settings/applications#installed',
    ],
    ['/object/company/1', '/object/company/1'],
  ])('should return the app path of %s', (href, expected) => {
    expect(getInternalAppPath({ href, appOrigin: APP_ORIGIN })).toBe(expected);
  });

  it.each([
    'https://example.com/objects/companies',
    'https://other.twenty.com/objects/companies',
    '//example.com/path',
    'mailto:sarah@acme.com',
    '#section',
    'blob:https://acme.twenty.com/1b9d6bcd',
    undefined,
  ])('should not treat %s as an app path', (href) => {
    expect(getInternalAppPath({ href, appOrigin: APP_ORIGIN })).toBeUndefined();
  });
});
