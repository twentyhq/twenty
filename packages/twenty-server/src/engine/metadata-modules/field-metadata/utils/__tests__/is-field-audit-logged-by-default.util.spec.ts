import { FieldMetadataType } from 'twenty-shared/types';

import { isFieldAuditLoggedByDefault } from 'src/engine/metadata-modules/field-metadata/utils/is-field-audit-logged-by-default.util';

describe('isFieldAuditLoggedByDefault', () => {
  it('should audit log a plain field', () => {
    expect(
      isFieldAuditLoggedByDefault({ type: FieldMetadataType.NUMBER }),
    ).toBe(true);
  });

  it('should not audit log a formula field', () => {
    expect(
      isFieldAuditLoggedByDefault({
        type: FieldMetadataType.NUMBER,
        formula: { expression: 'price * quantity' },
      }),
    ).toBe(false);
  });

  it('should not audit log a field whose type renders blank in the timeline', () => {
    expect(
      isFieldAuditLoggedByDefault({ type: FieldMetadataType.POSITION }),
    ).toBe(false);
  });
});
