import {
  getFieldWidgetAvailableDisplayModes,
  getFieldWidgetDefaultDisplayMode,
} from '../getFieldWidgetDisplayModeConfig';

import { FieldDisplayMode, FieldMetadataType } from '@/types';

describe('getFieldWidgetDisplayModeConfig', () => {
  it('allows text fields to use field or editor display modes', () => {
    expect(
      getFieldWidgetAvailableDisplayModes({
        fieldType: FieldMetadataType.TEXT,
      }),
    ).toEqual([FieldDisplayMode.FIELD, FieldDisplayMode.EDITOR]);
  });

  it('keeps field as the default display mode for text fields', () => {
    expect(getFieldWidgetDefaultDisplayMode(FieldMetadataType.TEXT)).toBe(
      FieldDisplayMode.FIELD,
    );
  });

  it('falls back to field mode for field types that do not support editor mode', () => {
    expect(
      getFieldWidgetAvailableDisplayModes({
        fieldType: FieldMetadataType.NUMBER,
      }).includes(FieldDisplayMode.EDITOR),
    ).toBe(false);
    expect(getFieldWidgetDefaultDisplayMode(FieldMetadataType.NUMBER)).toBe(
      FieldDisplayMode.FIELD,
    );
  });
});
