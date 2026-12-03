import { FieldDisplayMode, FieldMetadataType, RelationType } from '@/types';

import {
  getFieldWidgetAvailableDisplayModes,
  getFieldWidgetDefaultDisplayMode,
} from '@/utils/views/getFieldWidgetDisplayModeConfig';

describe('getFieldWidgetDisplayModeConfig', () => {
  it('allows text fields to use field or editor display modes', () => {
    expect(getFieldWidgetAvailableDisplayModes(FieldMetadataType.TEXT)).toEqual(
      [FieldDisplayMode.FIELD, FieldDisplayMode.EDITOR],
    );
  });

  it('keeps field as the default display mode for text fields', () => {
    expect(getFieldWidgetDefaultDisplayMode(FieldMetadataType.TEXT)).toBe(
      FieldDisplayMode.FIELD,
    );
  });

  it('falls back to field mode for field types that do not support editor mode', () => {
    expect(
      getFieldWidgetAvailableDisplayModes(FieldMetadataType.NUMBER).includes(
        FieldDisplayMode.EDITOR,
      ),
    ).toBe(false);
    expect(getFieldWidgetDefaultDisplayMode(FieldMetadataType.NUMBER)).toBe(
      FieldDisplayMode.FIELD,
    );
  });
  it('only offers tables for one-to-many relations', () => {
    expect(
      getFieldWidgetAvailableDisplayModes(
        FieldMetadataType.RELATION,
        RelationType.ONE_TO_MANY,
      ),
    ).toContain(FieldDisplayMode.TABLE);
    expect(
      getFieldWidgetAvailableDisplayModes(
        FieldMetadataType.RELATION,
        RelationType.MANY_TO_ONE,
      ),
    ).not.toContain(FieldDisplayMode.TABLE);
  });
});
