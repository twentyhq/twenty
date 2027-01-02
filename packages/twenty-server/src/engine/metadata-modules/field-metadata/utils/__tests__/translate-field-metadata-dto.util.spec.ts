import { type FieldMetadataDTO } from 'src/engine/metadata-modules/field-metadata/dtos/field-metadata.dto';
import { translateFieldMetadataDto } from 'src/engine/metadata-modules/field-metadata/utils/translate-field-metadata-dto.util';
import { type EffectiveEntityI18nContext } from 'src/engine/metadata-modules/overrides/types/effective-entity-i18n-context.type';

const WORKSPACE_CUSTOM = '20202020-aaaa-4aaa-8aaa-000000000001';
const OWNER = '20202020-bbbb-4bbb-8bbb-000000000002';

const fieldMetadataDto = {
  label: 'Company',
  description: undefined,
  icon: undefined,
};

const i18nContext: EffectiveEntityI18nContext = {
  locale: 'fr-FR',
  i18nInstance: { _: () => 'Entreprise' },
  isStandardApp: true,
  workspaceCustomApplicationUniversalIdentifier: WORKSPACE_CUSTOM,
  ownerApplicationUniversalIdentifier: OWNER,
};

describe('translateFieldMetadataDto', () => {
  it('translates the label and returns empty strings for a missing description and icon', () => {
    expect(
      translateFieldMetadataDto({ fieldMetadataDto, i18nContext }),
    ).toEqual({
      ...fieldMetadataDto,
      label: 'Entreprise',
      description: '',
      icon: '',
    });
  });

  it('prefers the workspace icon override over the one of the owner application', () => {
    const resolveIcon = (overrides: FieldMetadataDTO['overrides']) =>
      translateFieldMetadataDto({
        fieldMetadataDto: {
          ...fieldMetadataDto,
          icon: 'IconBuilding',
          overrides,
        },
        i18nContext,
      }).icon;

    expect(resolveIcon(undefined)).toBe('IconBuilding');
    expect(resolveIcon({ [OWNER]: { icon: 'IconHome' } })).toBe('IconHome');
    expect(
      resolveIcon({
        [OWNER]: { icon: 'IconHome' },
        [WORKSPACE_CUSTOM]: { icon: 'IconStar' },
      }),
    ).toBe('IconStar');
  });

  it('keeps the icon override of an application field that has no catalog', () => {
    expect(
      translateFieldMetadataDto({
        fieldMetadataDto: {
          ...fieldMetadataDto,
          icon: 'IconBuilding',
          overrides: { [WORKSPACE_CUSTOM]: { icon: 'IconStar' } },
        },
        i18nContext: { ...i18nContext, isStandardApp: false },
      }).icon,
    ).toBe('IconStar');
  });
});
