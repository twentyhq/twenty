import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

import { fromCloudflareCustomHostnameToDnsHostname } from 'src/engine/core-modules/dns-manager/drivers/cloudflare/utils/from-cloudflare-custom-hostname-to-dns-hostname.util';

const toDnsHostname = (overrides: Partial<CustomHostnameListResponse> = {}) =>
  fromCloudflareCustomHostnameToDnsHostname({
    customHostname: {
      id: 'hostname-id',
      hostname: 'crm.example.com',
      created_at: '2020-01-01T00:00:00.000Z',
      ssl: { status: 'active' },
      ...overrides,
    },
    dcvDelegationId: 'delegation-id',
  });

describe('fromCloudflareCustomHostnameToDnsHostname', () => {
  it.each([
    ['active', 'success'],
    ['pending_validation', 'pending'],
    ['pending_deployment', 'pending'],
    [undefined, 'pending'],
    ['validation_timed_out', 'validation_timed_out'],
  ] as const)('maps ssl status %s to %s', (status, expected) => {
    expect(toDnsHostname({ ssl: { status } }).recordStatuses.ssl).toBe(
      expected,
    );
  });

  it('reports the redirection as pending right after creation', () => {
    expect(
      toDnsHostname({
        created_at: new Date().toISOString(),
        verification_errors: ['custom hostname does not CNAME to this zone.'],
      }).recordStatuses.redirection,
    ).toBe('pending');
  });

  it('reports a redirection error when the hostname does not point to the zone', () => {
    expect(
      toDnsHostname({
        verification_errors: ['custom hostname does not CNAME to this zone.'],
      }).recordStatuses.redirection,
    ).toBe('error');
  });

  it('reports the redirection as working otherwise', () => {
    expect(toDnsHostname().recordStatuses.redirection).toBe('success');
  });

  it('uses the certificate record returned by Cloudflare', () => {
    const ssl = {
      status: 'active' as const,
      dcv_delegation_records: [
        { cname: 'record-key', cname_target: 'record-value' },
      ],
    };

    expect(toDnsHostname({ ssl }).certificateRecord).toEqual({
      key: 'record-key',
      value: 'record-value',
    });
  });

  it('builds the certificate record from the delegation id when Cloudflare returns none', () => {
    expect(toDnsHostname().certificateRecord).toEqual({
      key: '_acme-challenge.crm.example.com',
      value: 'crm.example.com.delegation-id.dcv.cloudflare.com',
    });
  });
});
