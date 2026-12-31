import { getNativePageKeyFromPathname } from '@/navigation-menu-item/display/native-page/utils/getNativePageKeyFromPathname';

describe('getNativePageKeyFromPathname', () => {
  it.each([
    ['/workflows', 'workflows'],
    ['/workflow/0b8a5f2e-7d3c-4b8e-9f1a-2c6d4e8f0a1b', 'workflows'],
    ['/agents', 'agents'],
    ['/agent/2d1c4e8f-6a3b-4c5d-8e9f-0a1b2c3d4e5f', 'agents'],
    ['/functions', 'functions'],
    ['/function/5e4d3c2b-1a0f-4e9d-8c7b-6a5f4e3d2c1b', 'functions'],
    ['/outgoing-webhooks', 'webhooks'],
    ['/outgoing-webhooks/new', 'webhooks'],
    ['/outgoing-webhook/7c6b5a4f-3e2d-4c1b-8a9f-0e1d2c3b4a5f', 'webhooks'],
  ])('resolves %s to %s', (pathname, nativePageKey) => {
    expect(getNativePageKeyFromPathname(pathname)).toBe(nativePageKey);
  });

  it.each(['/objects/people', '/object/person/record-1', '/settings/objects'])(
    'resolves %s to no native page',
    (pathname) => {
      expect(getNativePageKeyFromPathname(pathname)).toBeNull();
    },
  );
});
