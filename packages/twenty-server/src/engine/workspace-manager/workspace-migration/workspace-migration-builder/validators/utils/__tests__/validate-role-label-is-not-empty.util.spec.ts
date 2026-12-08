import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { validateRoleLabelIsNotEmpty } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-role-label-is-not-empty.util';

describe('validateRoleLabelIsNotEmpty', () => {
  it.each(['', '   '])('should reject label %j', (label) => {
    expect(validateRoleLabelIsNotEmpty({ label })).toEqual([
      expect.objectContaining({ code: PermissionsExceptionCode.INVALID_ARG }),
    ]);
  });

  it('should accept a non-empty label', () => {
    expect(validateRoleLabelIsNotEmpty({ label: 'Sales' })).toEqual([]);
  });
});
