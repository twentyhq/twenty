import { toAllowedOutboundHostsOrThrow } from 'src/engine/core-modules/application/utils/to-allowed-outbound-hosts-or-throw.util';

describe('toAllowedOutboundHostsOrThrow', () => {
  it('keeps outbound traffic unrestricted when the manifest declares no hosts', () => {
    expect(toAllowedOutboundHostsOrThrow(undefined)).toBeNull();
  });

  it('returns the declared hosts once each', () => {
    expect(
      toAllowedOutboundHostsOrThrow([
        'us-west-2.recall.ai',
        '*.recall.ai',
        'us-west-2.recall.ai',
      ]),
    ).toEqual(['us-west-2.recall.ai', '*.recall.ai']);
  });

  it.each([['https://api.recall.ai'], ['localhost'], [42], [null]])(
    'refuses %p',
    (allowedOutboundHost) => {
      expect(() =>
        toAllowedOutboundHostsOrThrow([allowedOutboundHost]),
      ).toThrow('Invalid allowed outbound host');
    },
  );

  it('refuses a value that is not a list', () => {
    expect(() => toAllowedOutboundHostsOrThrow('api.recall.ai')).toThrow(
      'allowedOutboundHosts must be an array of hostnames',
    );
  });

  it('refuses more than the maximum number of hosts', () => {
    expect(() =>
      toAllowedOutboundHostsOrThrow(
        Array.from({ length: 51 }, (_, index) => `host-${index}.example.com`),
      ),
    ).toThrow('Too many allowed outbound hosts');
  });
});
