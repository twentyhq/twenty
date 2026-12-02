import { FieldMetadataType } from 'twenty-shared/types';

import { isAuditLoggableField } from 'src/engine/metadata-modules/field-metadata/utils/is-audit-loggable-field.util';

describe('isAuditLoggableField', () => {
  it('should audit log a plain field', () => {
    expect(isAuditLoggableField({ type: FieldMetadataType.NUMBER })).toBe(true);
  });

  it('should not audit log a formula field', () => {
    expect(
      isAuditLoggableField({
        type: FieldMetadataType.NUMBER,
        formula: { expression: 'price * quantity' },
      }),
    ).toBe(false);
  });

  it('should not audit log a field whose type renders blank in the timeline', () => {
    expect(isAuditLoggableField({ type: FieldMetadataType.POSITION })).toBe(
      false,
    );
  });
});
