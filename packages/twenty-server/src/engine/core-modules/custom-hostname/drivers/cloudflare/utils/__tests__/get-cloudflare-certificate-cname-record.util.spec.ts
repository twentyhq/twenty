import { getCloudflareCertificateCnameRecord } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-cloudflare-certificate-cname-record.util';

describe('getCloudflareCertificateCnameRecord', () => {
  it('uses the record returned by Cloudflare', () => {
    const ssl = {
      status: 'active' as const,
      dcv_delegation_records: [
        { cname: 'record-key', cname_target: 'record-value' },
      ],
    };

    expect(
      getCloudflareCertificateCnameRecord({
        hostname: 'crm.example.com',
        ssl,
        dcvDelegationId: 'delegation-id',
      }),
    ).toEqual({ key: 'record-key', value: 'record-value' });
  });

  it('builds the record from the delegation id when Cloudflare returns none', () => {
    expect(
      getCloudflareCertificateCnameRecord({
        hostname: 'crm.example.com',
        ssl: {},
        dcvDelegationId: 'delegation-id',
      }),
    ).toEqual({
      key: '_acme-challenge.crm.example.com',
      value: 'crm.example.com.delegation-id.dcv.cloudflare.com',
    });
  });
});
