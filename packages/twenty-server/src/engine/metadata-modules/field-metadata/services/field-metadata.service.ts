import { Injectable } from '@nestjs/common';

import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type CreateFieldInput } from 'src/engine/metadata-modules/field-metadata/dtos/create-field.input';
import { type DeleteOneFieldInput } from 'src/engine/metadata-modules/field-metadata/dtos/delete-field.input';
import { type UpdateFieldInput } from 'src/engine/metadata-modules/field-metadata/dtos/update-field.input';
import { FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import {
  FieldMetadataException,
  FieldMetadataExceptionCode,
} from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-universal-identifier-in-universal-flat-entity-maps-or-throw.util';
import { computeResolvedOptionsByFieldMetadataId } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/compute-resolved-options-by-field-metadata-id.util';
import { type FlatFieldMetadataOptionMaps } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option-maps.type';
import { resolveFlatFieldMetadataOptions } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { fromCreateFieldInputToFlatFieldMetadatasToCreate } from 'src/engine/metadata-modules/flat-field-metadata/utils/from-create-field-input-to-flat-field-metadatas-to-create.util';
import { fromDeleteFieldInputToFlatFieldMetadatasToDelete } from 'src/engine/metadata-modules/flat-field-metadata/utils/from-delete-field-input-to-flat-field-metadatas-to-delete.util';
import { setFormulaFieldTreesOfBatch } from 'src/engine/metadata-modules/formula-field/utils/set-formula-field-trees-of-batch.util';
import { setFormulaFieldTrees } from 'src/engine/metadata-modules/formula-field/utils/set-formula-field-trees.util';
import { fromUpdateFieldInputToFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/from-update-field-input-to-flat-field-metadata.util';
import { throwOnFieldInputTranspilationsError } from 'src/engine/metadata-modules/flat-field-metadata/utils/throw-on-field-input-transpilations-error.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { EMPTY_ORCHESTRATOR_FAILURE_REPORT } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-failure-report.constant';
import { computeFieldMetadataOptionOperationsForFieldMetadatas } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/compute-field-metadata-option-operations-for-field-metadatas.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

@Injectable()
export class FieldMetadataService {
  constructor(
    @InjectWorkspaceScopedRepository(FieldMetadataEntity)
    private readonly fieldMetadataRepository: WorkspaceScopedRepository<FieldMetadataEntity>,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async findManyWithinWorkspace({
    workspaceId,
    fieldMetadataId,
    objectMetadataId,
    limit,
  }: {
    workspaceId: string;
    fieldMetadataId?: string;
    objectMetadataId?: string;
    limit: number;
  }): Promise<FieldMetadataEntity[]> {
    const fieldMetadataEntities = await this.fieldMetadataRepository.find(
      workspaceId,
      {
        where: {
          ...(isDefined(fieldMetadataId) ? { id: fieldMetadataId } : {}),
          ...(isDefined(objectMetadataId) ? { objectMetadataId } : {}),
        },
        take: limit,
      },
    );

    const { flatFieldMetadataMaps, flatFieldMetadataOptionMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldMetadataMaps',
        'flatFieldMetadataOptionMaps',
      ]);

    const optionsByFieldMetadataId = computeResolvedOptionsByFieldMetadataId({
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
    });

    return fieldMetadataEntities.map((fieldMetadataEntity) =>
      Object.assign(fieldMetadataEntity, {
        options:
          optionsByFieldMetadataId.get(fieldMetadataEntity.id) ??
          fieldMetadataEntity.options,
      }),
    );
  }

  // Fields returned to API callers carry their resolved options.
  private resolveFlatFieldMetadataWithOptions({
    flatFieldMetadata,
    flatFieldMetadataOptionMaps,
  }: {
    flatFieldMetadata: FlatFieldMetadata;
    flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMaps;
  }): FlatFieldMetadata {
    return {
      ...flatFieldMetadata,
      options: resolveFlatFieldMetadataOptions({
        flatFieldMetadata,
        flatFieldMetadataOptionMaps,
      }),
    };
  }

  async createOneField({
    createFieldInput,
    workspaceId,
    ownerFlatApplication,
  }: {
    createFieldInput: Omit<CreateFieldInput, 'workspaceId'>;
    workspaceId: string;
    ownerFlatApplication?: FlatApplication;
  }): Promise<FlatFieldMetadata> {
    const [createdFieldMetadata] = await this.createManyFields({
      workspaceId,
      createFieldInputs: [createFieldInput],
      ownerFlatApplication,
    });

    if (!isDefined(createdFieldMetadata)) {
      throw new FieldMetadataException(
        'Failed to create field metadata',
        FieldMetadataExceptionCode.INTERNAL_SERVER_ERROR,
      );
    }

    return createdFieldMetadata;
  }

  async deleteOneField({
    deleteOneFieldInput,
    workspaceId,
    isSystemBuild = false,
    ownerFlatApplication,
  }: {
    deleteOneFieldInput: DeleteOneFieldInput;
    workspaceId: string;
    isSystemBuild?: boolean;
    ownerFlatApplication?: FlatApplication;
  }): Promise<FlatFieldMetadata> {
    const resolvedOwnerFlatApplication =
      ownerFlatApplication ??
      (
        await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
          { workspaceId },
        )
      ).workspaceCustomFlatApplication;

    const {
      flatObjectMetadataMaps: existingFlatObjectMetadataMaps,
      flatIndexMaps: existingFlatIndexMaps,
      flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
      flatPageLayoutWidgetMaps: existingFlatPageLayoutWidgetMaps,
      flatFieldMetadataOptionMaps: existingFlatFieldMetadataOptionMaps,
    } = await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
      {
        workspaceId,
        flatMapsKeys: [
          'flatObjectMetadataMaps',
          'flatIndexMaps',
          'flatFieldMetadataMaps',
          'flatPageLayoutWidgetMaps',
          'flatFieldMetadataOptionMaps',
        ],
      },
    );

    const {
      flatFieldMetadatasToDelete,
      flatIndexesToDelete,
      flatIndexesToUpdate,
    } = fromDeleteFieldInputToFlatFieldMetadatasToDelete({
      deleteOneFieldInput,
      flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
      flatIndexMaps: existingFlatIndexMaps,
      flatObjectMetadataMaps: existingFlatObjectMetadataMaps,
    });

    const deletedFlatFieldMetadata = findFlatEntityByUniversalIdentifierOrThrow(
      {
        universalIdentifier: flatFieldMetadatasToDelete[0].universalIdentifier,
        flatEntityMaps: existingFlatFieldMetadataMaps,
      },
    );

    const deletedFieldIds = new Set(
      flatFieldMetadatasToDelete
        .map((f) => {
          const resolved = findFlatEntityByUniversalIdentifier({
            universalIdentifier: f.universalIdentifier,
            flatEntityMaps: existingFlatFieldMetadataMaps,
          });

          return resolved?.id;
        })
        .filter(isDefined),
    );

    const flatPageLayoutWidgetsToDelete = Object.values(
      existingFlatPageLayoutWidgetMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (widget) =>
          !isDefined(widget.deletedAt) &&
          widget.configuration?.configurationType ===
            WidgetConfigurationType.FIELD &&
          deletedFieldIds.has(widget.configuration.fieldMetadataId),
      );

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName: {
            fieldMetadata: {
              flatEntityToCreate: [],
              flatEntityToDelete: flatFieldMetadatasToDelete,
              flatEntityToUpdate: [],
            },
            fieldMetadataOption:
              computeFieldMetadataOptionOperationsForFieldMetadatas({
                flatFieldMetadatasToDelete,
                existingFlatFieldMetadataOptionMaps,
                applicationUniversalIdentifier:
                  resolvedOwnerFlatApplication.universalIdentifier,
              }),
            index: {
              flatEntityToCreate: [],
              flatEntityToDelete: flatIndexesToDelete,
              flatEntityToUpdate: flatIndexesToUpdate,
            },
            ...(flatPageLayoutWidgetsToDelete.length > 0
              ? {
                  pageLayoutWidget: {
                    flatEntityToCreate: [],
                    flatEntityToDelete: flatPageLayoutWidgetsToDelete,
                    flatEntityToUpdate: [],
                  },
                }
              : {}),
          },
          workspaceId,
          isSystemBuild,
          applicationUniversalIdentifier:
            resolvedOwnerFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while deleting field',
      );
    }

    return this.resolveFlatFieldMetadataWithOptions({
      flatFieldMetadata: deletedFlatFieldMetadata,
      flatFieldMetadataOptionMaps: existingFlatFieldMetadataOptionMaps,
    });
  }

  async updateOneField({
    updateFieldInput,
    workspaceId,
    isSystemBuild = false,
    ownerFlatApplication,
    shouldDeferActions,
  }: {
    updateFieldInput: Omit<UpdateFieldInput, 'workspaceId'>;
    workspaceId: string;
    isSystemBuild?: boolean;
    ownerFlatApplication?: FlatApplication;
    shouldDeferActions?: boolean;
  }): Promise<FlatFieldMetadata> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const resolvedOwnerFlatApplication =
      ownerFlatApplication ?? workspaceCustomFlatApplication;

    const {
      flatObjectMetadataMaps: existingFlatObjectMetadataMaps,
      flatIndexMaps: existingFlatIndexMaps,
      flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
      flatViewFilterMaps: existingFlatViewFilterMaps,
      flatViewGroupMaps: existingFlatViewGroupMaps,
      flatViewMaps: existingFlatViewMaps,
      flatViewFieldMaps: existingFlatViewFieldMaps,
      flatViewSortMaps: existingFlatViewSortMaps,
      flatFieldMetadataOptionMaps: existingFlatFieldMetadataOptionMaps,
      flatPageLayoutFilterMaps: existingFlatPageLayoutFilterMaps,
    } = await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
      {
        workspaceId,
        flatMapsKeys: [
          'flatObjectMetadataMaps',
          'flatIndexMaps',
          'flatFieldMetadataMaps',
          'flatViewFilterMaps',
          'flatViewGroupMaps',
          'flatViewMaps',
          'flatViewFieldMaps',
          'flatViewSortMaps',
          'flatFieldMetadataOptionMaps',
          'flatPageLayoutFilterMaps',
        ],
      },
    );

    const inputTranspilationResult = fromUpdateFieldInputToFlatFieldMetadata({
      flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
      flatIndexMaps: existingFlatIndexMaps,
      flatObjectMetadataMaps: existingFlatObjectMetadataMaps,
      updateFieldInput: { ...updateFieldInput, workspaceId },
      flatViewFilterMaps: existingFlatViewFilterMaps,
      flatViewGroupMaps: existingFlatViewGroupMaps,
      flatViewMaps: existingFlatViewMaps,
      flatViewFieldMaps: existingFlatViewFieldMaps,
      flatViewSortMaps: existingFlatViewSortMaps,
      flatFieldMetadataOptionMaps: existingFlatFieldMetadataOptionMaps,
      flatPageLayoutFilterMaps: existingFlatPageLayoutFilterMaps,
      flatApplication: resolvedOwnerFlatApplication,
      isSystemBuild,
      workspaceCustomApplicationUniversalIdentifier:
        workspaceCustomFlatApplication.universalIdentifier,
    });

    if (inputTranspilationResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        {
          report: {
            ...EMPTY_ORCHESTRATOR_FAILURE_REPORT(),
            fieldMetadata: [
              {
                errors: inputTranspilationResult.errors,
                type: 'update',
                metadataName: 'fieldMetadata',
                flatEntityMinimalInformation: {
                  id: '',
                },
              },
            ],
          },
          status: 'fail',
        },
        'Validation errors occurred while updating field',
      );
    }

    const {
      flatFieldMetadatasToUpdate: transpiledFlatFieldMetadatasToUpdate,
      flatFieldMetadatasToCreate,
      flatIndexMetadatasToUpdate,
      flatIndexMetadatasToDelete,
      flatIndexMetadatasToCreate,
      flatViewGroupsToCreate,
      flatViewGroupsToDelete,
      flatViewGroupsToUpdate,
      flatViewFiltersToDelete,
      flatViewFiltersToUpdate,
      flatViewFieldsToDelete,
      flatViewFieldsToUpdate,
      flatViewSortsToDelete,
      flatViewsToUpdate,
      flatViewsToDelete,
      flatPageLayoutFiltersToUpdate,
    } = inputTranspilationResult.result;
    const formulaTranspilationResults =
      transpiledFlatFieldMetadatasToUpdate.map((universalFlatFieldMetadata) =>
        setFormulaFieldTrees({
          universalFlatFieldMetadata,
          universalFlatObjectMetadataMaps: existingFlatObjectMetadataMaps,
          universalFlatFieldMetadataMaps: existingFlatFieldMetadataMaps,
          existingFormula:
            existingFlatFieldMetadataMaps.byUniversalIdentifier[
              universalFlatFieldMetadata.universalIdentifier
            ]?.formula,
        }),
      );

    throwOnFieldInputTranspilationsError(formulaTranspilationResults, {
      errorLabel: 'Validation errors occurred while updating field',
      type: 'update',
    });

    const flatFieldMetadatasToUpdate = formulaTranspilationResults.map(
      ({ result }) => result,
    );

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          shouldDeferActions,
          allFlatEntityOperationByMetadataName: {
            fieldMetadata: {
              flatEntityToCreate: flatFieldMetadatasToCreate,
              flatEntityToDelete: [],
              flatEntityToUpdate: flatFieldMetadatasToUpdate,
            },
            fieldMetadataOption:
              computeFieldMetadataOptionOperationsForFieldMetadatas({
                flatFieldMetadatasToCreate,
                // Without options in the input, a field only carries its stale stored copy.
                flatFieldMetadatasToUpdate: isDefined(updateFieldInput.options)
                  ? flatFieldMetadatasToUpdate
                  : [],
                existingFlatFieldMetadataOptionMaps,
                applicationUniversalIdentifier:
                  resolvedOwnerFlatApplication.universalIdentifier,
                workspaceCustomApplicationUniversalIdentifier:
                  workspaceCustomFlatApplication.universalIdentifier,
              }),
            index: {
              flatEntityToCreate: flatIndexMetadatasToCreate,
              flatEntityToDelete: flatIndexMetadatasToDelete,
              flatEntityToUpdate: flatIndexMetadatasToUpdate,
            },
            viewFilter: {
              flatEntityToCreate: [],
              flatEntityToDelete: flatViewFiltersToDelete,
              flatEntityToUpdate: flatViewFiltersToUpdate,
            },
            viewGroup: {
              flatEntityToCreate: flatViewGroupsToCreate,
              flatEntityToDelete: flatViewGroupsToDelete,
              flatEntityToUpdate: flatViewGroupsToUpdate,
            },
            view: {
              flatEntityToCreate: [],
              flatEntityToDelete: flatViewsToDelete,
              flatEntityToUpdate: flatViewsToUpdate,
            },
            viewField: {
              flatEntityToCreate: [],
              flatEntityToDelete: flatViewFieldsToDelete,
              flatEntityToUpdate: flatViewFieldsToUpdate,
            },
            viewSort: {
              flatEntityToCreate: [],
              flatEntityToDelete: flatViewSortsToDelete,
              flatEntityToUpdate: [],
            },
            pageLayoutFilter: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: flatPageLayoutFiltersToUpdate,
            },
          },
          workspaceId,
          isSystemBuild,
          applicationUniversalIdentifier:
            resolvedOwnerFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while updating field',
      );
    }

    const {
      flatFieldMetadataMaps: recomputedFlatFieldMetadataMaps,
      flatFieldMetadataOptionMaps: recomputedFlatFieldMetadataOptionMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatFieldMetadataMaps',
            'flatFieldMetadataOptionMaps',
          ],
        },
      );

    return this.resolveFlatFieldMetadataWithOptions({
      flatFieldMetadata: findFlatEntityByUniversalIdentifierOrThrow({
        universalIdentifier: flatFieldMetadatasToUpdate[0].universalIdentifier,
        flatEntityMaps: recomputedFlatFieldMetadataMaps,
      }),
      flatFieldMetadataOptionMaps: recomputedFlatFieldMetadataOptionMaps,
    });
  }

  async createManyFields({
    createFieldInputs,
    workspaceId,
    ownerFlatApplication,
    isSystemBuild = false,
    shouldDeferActions,
  }: {
    createFieldInputs: Omit<CreateFieldInput, 'workspaceId'>[];
    workspaceId: string;
    ownerFlatApplication?: FlatApplication;
    isSystemBuild?: boolean;
    shouldDeferActions?: boolean;
  }): Promise<FlatFieldMetadata[]> {
    if (createFieldInputs.length === 0) {
      return [];
    }

    const resolvedOwnerFlatApplication =
      ownerFlatApplication ??
      (
        await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
          { workspaceId },
        )
      ).workspaceCustomFlatApplication;

    const {
      flatObjectMetadataMaps: existingFlatObjectMetadataMaps,
      flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
      flatFieldMetadataOptionMaps: existingFlatFieldMetadataOptionMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
      'flatFieldMetadataOptionMaps',
    ]);

    const allTranspiledTranspilationInputs: Awaited<
      ReturnType<typeof fromCreateFieldInputToFlatFieldMetadatasToCreate>
    >[] = [];

    for (const createFieldInput of createFieldInputs) {
      allTranspiledTranspilationInputs.push(
        await fromCreateFieldInputToFlatFieldMetadatasToCreate({
          flatObjectMetadataMaps: existingFlatObjectMetadataMaps,
          flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
          createFieldInput,
          flatApplication: resolvedOwnerFlatApplication,
        }),
      );
    }

    throwOnFieldInputTranspilationsError(allTranspiledTranspilationInputs, {
      errorLabel: 'Multiple validation errors occurred while creating field',
    });

    const {
      flatFieldMetadatas: transpiledFlatFieldMetadatasToCreate,
      indexMetadatas: flatIndexMetadatasToCreate,
    } = allTranspiledTranspilationInputs.reduce(
      (acc, { result }) => ({
        flatFieldMetadatas: [
          ...acc.flatFieldMetadatas,
          ...result.flatFieldMetadatas,
        ],
        indexMetadatas: [...acc.indexMetadatas, ...result.indexMetadatas],
      }),
      { flatFieldMetadatas: [], indexMetadatas: [] },
    );
    const formulaTranspilationResults = setFormulaFieldTreesOfBatch({
      existingUniversalFlatFieldMetadataMaps: existingFlatFieldMetadataMaps,
      universalFlatFieldMetadatas: transpiledFlatFieldMetadatasToCreate,
    });

    throwOnFieldInputTranspilationsError(formulaTranspilationResults, {
      errorLabel: 'Multiple validation errors occurred while creating field',
    });

    const flatFieldMetadatasToCreate = formulaTranspilationResults.map(
      ({ result }) => result,
    );

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          shouldDeferActions,
          allFlatEntityOperationByMetadataName: {
            fieldMetadata: {
              flatEntityToCreate: flatFieldMetadatasToCreate,
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
            },
            fieldMetadataOption:
              computeFieldMetadataOptionOperationsForFieldMetadatas({
                flatFieldMetadatasToCreate,
                existingFlatFieldMetadataOptionMaps,
                applicationUniversalIdentifier:
                  resolvedOwnerFlatApplication.universalIdentifier,
              }),
            index: {
              flatEntityToCreate: flatIndexMetadatasToCreate,
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
            },
          },
          workspaceId,
          isSystemBuild,
          applicationUniversalIdentifier:
            resolvedOwnerFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Multiple validation errors occurred while creating fields',
      );
    }

    const {
      flatFieldMetadataMaps: recomputedFlatFieldMetadataMaps,
      flatFieldMetadataOptionMaps: recomputedFlatFieldMetadataOptionMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatFieldMetadataMaps',
            'flatFieldMetadataOptionMaps',
          ],
        },
      );

    return findManyFlatEntityByUniversalIdentifierInUniversalFlatEntityMapsOrThrow(
      {
        universalIdentifiers: allTranspiledTranspilationInputs.map(
          ({
            result: {
              flatFieldMetadatas: [firstCreatedFlatFieldMetadata],
            },
          }) =>
            firstCreatedFlatFieldMetadata.type ===
              FieldMetadataType.MORPH_RELATION &&
            isDefined(firstCreatedFlatFieldMetadata.morphId)
              ? firstCreatedFlatFieldMetadata.morphId
              : firstCreatedFlatFieldMetadata.universalIdentifier,
        ),
        flatEntityMaps: recomputedFlatFieldMetadataMaps,
      },
    ).map((flatFieldMetadata) =>
      this.resolveFlatFieldMetadataWithOptions({
        flatFieldMetadata,
        flatFieldMetadataOptionMaps: recomputedFlatFieldMetadataOptionMaps,
      }),
    );
  }
}
