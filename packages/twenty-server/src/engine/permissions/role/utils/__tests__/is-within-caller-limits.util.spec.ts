import { type RoleAccess } from 'twenty-shared/application';

import { MISSING_ROLE_ACCESS } from 'src/engine/permissions/role/constants/missing-role-access.constant';
import { isWithinCallerLimits } from 'src/engine/permissions/role/utils/is-within-caller-limits.util';

const GRANTING_ROLE_ACCESS = { ...MISSING_ROLE_ACCESS };
const REFUSING_ROLE_ACCESS = { ...MISSING_ROLE_ACCESS };

const isGrantedByRoleAccess = (roleAccess: RoleAccess) =>
  roleAccess === GRANTING_ROLE_ACCESS;

describe('isWithinCallerLimits', () => {
  it('should ignore what the main role holds', () => {
    expect(
      isWithinCallerLimits({
        callerRoleAccesses: {
          type: 'roles',
          mainRoleAccesses: [REFUSING_ROLE_ACCESS],
          limitingRoleAccesses: [GRANTING_ROLE_ACCESS],
        },
        isGrantedByRoleAccess,
      }),
    ).toBe(true);
  });

  it('should refuse when one limit refuses', () => {
    expect(
      isWithinCallerLimits({
        callerRoleAccesses: {
          type: 'roles',
          mainRoleAccesses: [GRANTING_ROLE_ACCESS],
          limitingRoleAccesses: [GRANTING_ROLE_ACCESS, REFUSING_ROLE_ACCESS],
        },
        isGrantedByRoleAccess,
      }),
    ).toBe(false);
  });

  it('should refuse a caller that resolved to no role', () => {
    expect(
      isWithinCallerLimits({
        callerRoleAccesses: {
          type: 'roles',
          mainRoleAccesses: [],
          limitingRoleAccesses: [],
        },
        isGrantedByRoleAccess,
      }),
    ).toBe(false);
  });
});
