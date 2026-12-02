import {
  getFieldWidgetAvailableDisplayModes,
  getFieldWidgetDefaultDisplayMode,
} from '../getFieldWidgetDisplayModeConfig';

import { FieldDisplayMode, FieldMetadataType, RelationType } from '@/types';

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

  it.each([
    [
      RelationType.ONE_TO_MANY,
      [FieldDisplayMode.FIELD, FieldDisplayMode.CARD, FieldDisplayMode.TABLE],
    ],
    [RelationType.MANY_TO_ONE, [FieldDisplayMode.FIELD, FieldDisplayMode.CARD]],
  ] as const)(
    'offers the supported display modes for a %s relation',
    (relationType, expected) => {
      expect(
        getFieldWidgetAvailableDisplayModes(
          FieldMetadataType.RELATION,
          relationType,
        ),
      ).toEqual(expected);
    },
  );
});
