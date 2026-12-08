import { buildFlatSearchFieldMetadataForField } from 'src/engine/metadata-modules/flat-search-field-metadata/utils/build-flat-search-field-metadata-for-field.util';
import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { computeSearchVectorRebuildTargetUniversalIdentifiers } from 'src/engine/workspace-manager/workspace-migration/utils/compute-search-vector-rebuild-target-universal-identifiers.util';
import { type UniversalUpdateObjectAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/object/types/workspace-migration-object-action.type';

const buildSearchFieldMetadata = ({
  objectUniversalIdentifier,
  fieldUniversalIdentifier,
}: {
  objectUniversalIdentifier: string;
  fieldUniversalIdentifier: string;
}) =>
  buildFlatSearchFieldMetadataForField({
    flatObjectMetadata: {
      applicationUniversalIdentifier: '20202020-0000-4000-8000-000000000001',
      universalIdentifier: objectUniversalIdentifier,
    },
    flatFieldMetadata: { universalIdentifier: fieldUniversalIdentifier },
    tsVectorFlatFieldMetadata: {
      universalIdentifier: `${objectUniversalIdentifier}-search-vector`,
    },
    position: 0,
  });

const personNameSearchFieldMetadata = buildSearchFieldMetadata({
  objectUniversalIdentifier: 'person',
  fieldUniversalIdentifier: 'person-name',
});

const companyNameSearchFieldMetadata = buildSearchFieldMetadata({
  objectUniversalIdentifier: 'company',
  fieldUniversalIdentifier: 'company-name',
});

const toFlatSearchFieldMetadataMaps: MetadataUniversalFlatEntityMaps<'searchFieldMetadata'> =
  {
    byUniversalIdentifier: {
      [personNameSearchFieldMetadata.universalIdentifier]:
        personNameSearchFieldMetadata,
      [companyNameSearchFieldMetadata.universalIdentifier]:
        companyNameSearchFieldMetadata,
    },
  };

const computeForObjectUpdate = (
  update: UniversalUpdateObjectAction['update'],
) =>
  computeSearchVectorRebuildTargetUniversalIdentifiers({
    orchestratorActionsReport: {
      ...createEmptyOrchestratorActionsReport(),
      objectMetadata: {
        create: [],
        update: [
          {
            type: 'update',
            metadataName: 'objectMetadata',
            universalIdentifier: 'person',
            update,
          },
        ],
        delete: [],
      },
    },
    toFlatSearchFieldMetadataMaps,
    toFlatFieldMetadataMaps: { byUniversalIdentifier: {} },
  });

describe('computeSearchVectorRebuildTargetUniversalIdentifiers', () => {
  it('should rebuild the search vector of an object whose label identifier changes', () => {
    expect(
      computeForObjectUpdate({
        labelIdentifierFieldMetadataUniversalIdentifier: 'person-job-title',
      }),
    ).toEqual(new Set(['person-search-vector']));
  });

  it('should rebuild the search vector of an object whose label identifier is unset', () => {
    expect(
      computeForObjectUpdate({
        labelIdentifierFieldMetadataUniversalIdentifier: null,
      }),
    ).toEqual(new Set(['person-search-vector']));
  });

  it('should not rebuild any search vector when the label identifier is unchanged', () => {
    expect(computeForObjectUpdate({ labelSingular: 'Contact' })).toEqual(
      new Set(),
    );
  });
});
