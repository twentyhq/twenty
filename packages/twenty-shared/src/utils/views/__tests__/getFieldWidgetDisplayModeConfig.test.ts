import { FieldDisplayMode, FieldMetadataType, RelationType } from '@/types';
import { getFieldWidgetDisplayModeConfig } from '@/utils/views/getFieldWidgetDisplayModeConfig';

describe('getFieldWidgetDisplayModeConfig', () => {
  it('offers the editor for text fields and defaults to field mode', () => {
    expect(
      getFieldWidgetDisplayModeConfig({ fieldType: FieldMetadataType.TEXT }),
    ).toEqual({
      defaultDisplayMode: FieldDisplayMode.FIELD,
      availableDisplayModes: [FieldDisplayMode.FIELD, FieldDisplayMode.EDITOR],
    });
  });
  it('falls back to field mode for other field types', () => {
    expect(
      getFieldWidgetDisplayModeConfig({ fieldType: FieldMetadataType.NUMBER }),
    ).toEqual({
      defaultDisplayMode: FieldDisplayMode.FIELD,
      availableDisplayModes: [FieldDisplayMode.FIELD],
    });
  });
  it.each([
    [
      RelationType.ONE_TO_MANY,
      [FieldDisplayMode.FIELD, FieldDisplayMode.CARD, FieldDisplayMode.TABLE],
    ],
    [RelationType.MANY_TO_ONE, [FieldDisplayMode.FIELD, FieldDisplayMode.CARD]],
  ] as const)(
    'offers the supported layouts for %s relations',
    (relationType, availableDisplayModes) => {
      expect(
        getFieldWidgetDisplayModeConfig({
          fieldType: FieldMetadataType.RELATION,
          relationType,
        }),
      ).toEqual({
        defaultDisplayMode: FieldDisplayMode.CARD,
        availableDisplayModes,
      });
    },
  );

  it('keeps later calls independent of changes to a returned configuration', () => {
    const field = {
      fieldType: FieldMetadataType.RELATION,
      relationType: RelationType.ONE_TO_MANY,
    };
    const config = getFieldWidgetDisplayModeConfig(field);

    config.defaultDisplayMode = FieldDisplayMode.FIELD;
    config.availableDisplayModes.pop();

    expect(getFieldWidgetDisplayModeConfig(field)).toEqual({
      defaultDisplayMode: FieldDisplayMode.CARD,
      availableDisplayModes: [
        FieldDisplayMode.FIELD,
        FieldDisplayMode.CARD,
        FieldDisplayMode.TABLE,
      ],
    });
  });
});
