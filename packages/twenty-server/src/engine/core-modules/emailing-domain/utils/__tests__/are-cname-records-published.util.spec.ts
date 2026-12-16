import { resolveCname } from 'node:dns/promises';

import { type VerificationRecord } from 'src/engine/core-modules/emailing-domain/drivers/types/verifications-record.type';
import { areCnameRecordsPublished } from 'src/engine/core-modules/emailing-domain/utils/are-cname-records-published.util';

jest.mock('node:dns/promises', () => ({ resolveCname: jest.fn() }));

const cnameRecords: VerificationRecord[] = [
  {
    type: 'CNAME',
    key: 'first._domainkey.example.com',
    value: 'first.dkim.amazonses.com',
  },
  {
    type: 'CNAME',
    key: 'second._domainkey.example.com',
    value: 'second.dkim.amazonses.com',
  },
];

describe('areCnameRecordsPublished', () => {
  it('should accept records whose targets differ only in case', async () => {
    jest
      .mocked(resolveCname)
      .mockResolvedValueOnce(['First.DKIM.amazonses.com'])
      .mockResolvedValueOnce(['second.dkim.amazonses.com']);

    expect(await areCnameRecordsPublished(cnameRecords)).toBe(true);
    expect(resolveCname).toHaveBeenCalledTimes(2);
    expect(resolveCname).toHaveBeenNthCalledWith(
      1,
      'first._domainkey.example.com',
    );
    expect(resolveCname).toHaveBeenNthCalledWith(
      2,
      'second._domainkey.example.com',
    );
  });

  it('should reject a record that points to another target', async () => {
    jest
      .mocked(resolveCname)
      .mockResolvedValueOnce(['first.dkim.amazonses.com'])
      .mockResolvedValueOnce(['elsewhere.example.net']);

    expect(await areCnameRecordsPublished(cnameRecords)).toBe(false);
    expect(resolveCname).toHaveBeenCalledTimes(2);
    expect(resolveCname).toHaveBeenNthCalledWith(
      1,
      'first._domainkey.example.com',
    );
    expect(resolveCname).toHaveBeenNthCalledWith(
      2,
      'second._domainkey.example.com',
    );
  });

  it('should reject a record missing from DNS', async () => {
    jest
      .mocked(resolveCname)
      .mockRejectedValueOnce(
        Object.assign(new Error('queryCname ENODATA'), { code: 'ENODATA' }),
      );

    expect(await areCnameRecordsPublished(cnameRecords)).toBe(false);
    expect(resolveCname).toHaveBeenCalledTimes(1);
    expect(resolveCname).toHaveBeenCalledWith('first._domainkey.example.com');
  });
});
