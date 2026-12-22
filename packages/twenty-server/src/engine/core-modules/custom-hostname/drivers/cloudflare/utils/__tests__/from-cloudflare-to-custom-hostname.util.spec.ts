import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

import { fromCloudflareToCustomHostname } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/from-cloudflare-to-custom-hostname.util';

const toCustomHostname = (
  overrides: Partial<CustomHostnameListResponse> = {},
) =>
  fromCloudflareToCustomHostname({
    cloudflareCustomHostname: {
      id: 'hostname-id',
      hostname: 'crm.example.com',
      created_at: '2020-01-01T00:00:00.000Z',
      ssl: { status: 'active' },
      ...overrides,
    },
    dcvDelegationId: 'delegation-id',
  });

describe('fromCloudflareToCustomHostname', () => {
  it.each([
    ['active', 'success'],
    ['pending_validation', 'pending'],
    ['pending_deployment', 'pending'],
    [undefined, 'pending'],
    ['validation_timed_out', 'validation_timed_out'],
  ] as const)('maps ssl status %s to %s', (status, expected) => {
    expect(toCustomHostname({ ssl: { status } }).recordStatuses.ssl).toBe(
      expected,
    );
  });

  it('reports the redirection as pending right after creation', () => {
    expect(
      toCustomHostname({
        created_at: new Date().toISOString(),
        verification_errors: ['custom hostname does not CNAME to this zone.'],
      }).recordStatuses.redirection,
    ).toBe('pending');
  });

  it('reports a redirection error when the hostname does not point to the zone', () => {
    expect(
      toCustomHostname({
        verification_errors: ['custom hostname does not CNAME to this zone.'],
      }).recordStatuses.redirection,
    ).toBe('error');
  });

  it('reports the redirection as working otherwise', () => {
    expect(toCustomHostname().recordStatuses.redirection).toBe('success');
  });

  it('uses the certificate record returned by Cloudflare', () => {
    const ssl = {
      status: 'active' as const,
      dcv_delegation_records: [
        { cname: 'record-key', cname_target: 'record-value' },
      ],
    };

    expect(toCustomHostname({ ssl }).certificateCnameRecord).toEqual({
      key: 'record-key',
      value: 'record-value',
    });
  });

  it('builds the certificate record from the delegation id when Cloudflare returns none', () => {
    expect(toCustomHostname().certificateCnameRecord).toEqual({
      key: '_acme-challenge.crm.example.com',
      value: 'crm.example.com.delegation-id.dcv.cloudflare.com',
    });
  });
});
