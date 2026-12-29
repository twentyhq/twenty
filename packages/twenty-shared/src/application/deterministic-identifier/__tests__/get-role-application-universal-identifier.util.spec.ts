import { getRoleApplicationUniversalIdentifier } from '@/application/deterministic-identifier/get-role-application-universal-identifier.util';

const APP = '11111111-1111-4111-8111-111111111111';
const ROLE = '55555555-5555-4555-8555-555555555555';
const AUTHORIZED_APPLICATION = '99999999-9999-4999-8999-999999999999';

describe('getRoleApplicationUniversalIdentifier', () => {
  it('derives a deterministic id from the authorized application within its role', () => {
    expect(
      getRoleApplicationUniversalIdentifier({
        applicationUniversalIdentifier: APP,
        roleUniversalIdentifier: ROLE,
        authorizedApplicationUniversalIdentifier: AUTHORIZED_APPLICATION,
      }),
    ).toBe('799fb3bc-fe26-5c8b-8749-83742cb85c89');
  });
});
