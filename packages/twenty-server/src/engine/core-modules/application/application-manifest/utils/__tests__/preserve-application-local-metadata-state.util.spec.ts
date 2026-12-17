import { preserveApplicationLocalMetadataState } from 'src/engine/core-modules/application/application-manifest/utils/preserve-application-local-metadata-state.util';

describe('preserveApplicationLocalMetadataState', () => {
  it('keeps workspace overrides and activation while accepting app updates', () => {
    expect(
      preserveApplicationLocalMetadataState({
        metadataName: 'viewField',
        existingEntity: {
          label: 'Old app label',
          overrides: { label: 'Workspace label' },
          isActive: false,
        },
        manifestEntity: {
          label: 'New app label',
          overrides: null,
          isActive: true,
        },
      }),
    ).toEqual({
      label: 'New app label',
      overrides: { label: 'Workspace label' },
      isActive: false,
    });
  });

  it('does not add local-state properties to metadata that does not support them', () => {
    expect(
      preserveApplicationLocalMetadataState({
        metadataName: 'viewField',
        existingEntity: { label: 'Old app label', isActive: false },
        manifestEntity: { label: 'New app label', isActive: true },
      }),
    ).toEqual({ label: 'New app label', isActive: true });
  });

  it('preserves universal overrides used by relation-bearing metadata', () => {
    expect(
      preserveApplicationLocalMetadataState({
        metadataName: 'viewField',
        existingEntity: {
          universalOverrides: { pageLayoutUniversalIdentifier: 'layout-old' },
          isActive: false,
        },
        manifestEntity: {
          universalOverrides: null,
          isActive: true,
        },
      }),
    ).toEqual({
      universalOverrides: { pageLayoutUniversalIdentifier: 'layout-old' },
      isActive: false,
    });
  });

  describe('when the workspace sorts by another related field', () => {
    const existingEntity: {
      fieldMetadataUniversalIdentifier: string;
      universalOverrides: object | null;
      isActive: boolean;
    } = {
      fieldMetadataUniversalIdentifier: 'company',
      universalOverrides: {
        workspace: {
          direction: 'DESC',
          subFieldName: null,
          relationTargetFieldMetadataUniversalIdentifier: 'company-employees',
        },
      },
      isActive: true,
    };

    it('keeps the choice of the workspace while the app sorts by the same field', () => {
      expect(
        preserveApplicationLocalMetadataState({
          metadataName: 'viewSort',
          existingEntity,
          manifestEntity: {
            fieldMetadataUniversalIdentifier: 'company',
            universalOverrides: null,
            isActive: true,
          },
        }),
      ).toEqual(existingEntity);
    });

    it('drops the related field once the app sorts by another field', () => {
      expect(
        preserveApplicationLocalMetadataState({
          metadataName: 'viewSort',
          existingEntity,
          manifestEntity: {
            fieldMetadataUniversalIdentifier: 'point-of-contact',
            universalOverrides: null,
            isActive: true,
          },
        }),
      ).toEqual({
        fieldMetadataUniversalIdentifier: 'point-of-contact',
        universalOverrides: { workspace: { direction: 'DESC' } },
        isActive: true,
      });
    });
  });
});
