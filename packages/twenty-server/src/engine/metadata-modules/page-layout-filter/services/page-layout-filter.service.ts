import { Injectable } from '@nestjs/common';

import { FeatureFlagKey } from 'twenty-shared/types';
import { computeDiffBetweenObjects, isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { splitEntitiesByRemovalStrategy } from 'src/engine/metadata-modules/flat-entity/utils/split-entities-by-removal-strategy.util';
import { PAGE_LAYOUT_TYPES_SUPPORTING_FILTERS } from 'src/engine/metadata-modules/flat-page-layout-filter/constants/page-layout-types-supporting-filters.constant';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { reconstructFlatPageLayoutFilters } from 'src/engine/metadata-modules/flat-page-layout-filter/utils/reconstruct-flat-page-layout-filters.util';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { dispatchIsActiveUpdateToAuthoredOverride } from 'src/engine/metadata-modules/overrides/utils/dispatch-is-active-update-to-authored-override.util';
import { isCallerOverridingEntity } from 'src/engine/metadata-modules/overrides/utils/is-caller-overriding-entity.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { sanitizeOverridableEntityInput } from 'src/engine/metadata-modules/overrides/utils/sanitize-overridable-entity-input.util';
import { type UpdatePageLayoutFilterInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/update-page-layout-filter.input';
import { type PageLayoutFilterDTO } from 'src/engine/metadata-modules/page-layout-filter/dtos/page-layout-filter.dto';
import {
  PageLayoutFilterException,
  PageLayoutFilterExceptionCode,
} from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { PageLayoutFilterBindingReadService } from 'src/engine/metadata-modules/page-layout-filter/services/page-layout-filter-binding-read.service';
import { type PageLayoutDTO } from 'src/engine/metadata-modules/page-layout/dtos/page-layout.dto';

@Injectable()
export class PageLayoutFilterService {
  constructor(
    private readonly featureFlagService: FeatureFlagService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly pageLayoutFilterBindingReadService: PageLayoutFilterBindingReadService,
  ) {}

  async findByPageLayout({
    pageLayout,
    workspaceId,
  }: {
    pageLayout: Pick<PageLayoutDTO, 'id' | 'type'>;
    workspaceId: string;
  }): Promise<PageLayoutFilterDTO[]> {
    if (
      !PAGE_LAYOUT_TYPES_SUPPORTING_FILTERS.includes(pageLayout.type) ||
      !(await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED,
        workspaceId,
      ))
    ) {
      return [];
    }

    const { flatPageLayoutMaps, flatPageLayoutFilterMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatPageLayoutMaps', 'flatPageLayoutFilterMaps'],
        },
      );

    const flatPageLayout = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: pageLayout.id,
      flatEntityMaps: flatPageLayoutMaps,
    });

    if (!isDefined(flatPageLayout) || isDefined(flatPageLayout.deletedAt)) {
      return [];
    }

    const filters = reconstructFlatPageLayoutFilters({
      pageLayoutId: pageLayout.id,
      filterIds: flatPageLayout.filterIds,
      flatPageLayoutFilterMaps,
    })
      .map((flatEntity) =>
        resolveEffectiveFlatEntity({
          metadataName: 'pageLayoutFilter',
          flatEntity,
        }),
      )
      .filter((filter) => filter.isActive);
    const bindingsByFilterId =
      await this.pageLayoutFilterBindingReadService.findByFilters({
        workspaceId,
        filters,
      });

    return filters.map(
      ({
        id,
        type,
        label,
        position,
        icon,
        fieldMetadataId,
        targetObjectMetadataId,
        defaultValue,
      }) => ({
        id,
        type,
        label,
        position,
        icon,
        fieldMetadataId,
        targetObjectMetadataId,
        defaultValue,
        bindings: (bindingsByFilterId[id] ?? []).map(
          ({
            id,
            pageLayoutWidgetId,
            fieldMetadataId,
            relationTargetFieldMetadataId,
            subFieldName,
          }) => ({
            id,
            pageLayoutWidgetId,
            fieldMetadataId,
            relationTargetFieldMetadataId,
            subFieldName,
          }),
        ),
      }),
    );
  }

  async computeOperations({
    pageLayout,
    workspaceId,
    workspaceCustomApplication,
    filters,
  }: {
    pageLayout: FlatPageLayout;
    workspaceId: string;
    workspaceCustomApplication: Pick<
      FlatApplication,
      'id' | 'universalIdentifier'
    >;
    filters: UpdatePageLayoutFilterInput[];
  }): Promise<FlatEntityToCreateDeleteUpdate<'pageLayoutFilter'>> {
    if (
      !(await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED,
        workspaceId,
      ))
    ) {
      throw new PageLayoutFilterException({
        message: 'Dashboard filters are disabled for this workspace',
        code: PageLayoutFilterExceptionCode.PAGE_LAYOUT_FILTERS_DISABLED,
      });
    }

    const {
      flatPageLayoutFilterMaps,
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatPageLayoutFilterMaps',
            'flatFieldMetadataMaps',
            'flatObjectMetadataMaps',
          ],
        },
      );

    const existingFilters = reconstructFlatPageLayoutFilters({
      pageLayoutId: pageLayout.id,
      filterIds: pageLayout.filterIds,
      flatPageLayoutFilterMaps,
    });

    const receivedFilters = filters.map((filter) => {
      const id = filter.id.toLowerCase();
      const existingFilter = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: id,
        flatEntityMaps: flatPageLayoutFilterMaps,
      });

      if (
        isDefined(existingFilter) &&
        (existingFilter.pageLayoutId !== pageLayout.id ||
          isDefined(existingFilter.deletedAt))
      ) {
        throw new PageLayoutFilterException({
          message: 'Filter ID is unavailable for this page layout',
          code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        });
      }

      const effectiveFilter = isDefined(existingFilter)
        ? resolveEffectiveFlatEntity({
            metadataName: 'pageLayoutFilter',
            flatEntity: existingFilter,
          })
        : undefined;

      const fieldMetadataId =
        filter.fieldMetadataId === undefined
          ? (effectiveFilter?.fieldMetadataId ?? null)
          : (filter.fieldMetadataId?.toLowerCase() ?? null);
      const sourceField = isDefined(fieldMetadataId)
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: fieldMetadataId,
            flatEntityMaps: flatFieldMetadataMaps,
          })
        : undefined;

      if (isDefined(fieldMetadataId) && !isDefined(sourceField)) {
        throw new PageLayoutFilterException({
          message: `Field ${fieldMetadataId} not found`,
          code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        });
      }

      const targetObjectMetadataId =
        filter.targetObjectMetadataId === undefined
          ? (effectiveFilter?.targetObjectMetadataId ?? null)
          : (filter.targetObjectMetadataId?.toLowerCase() ?? null);
      const targetObject = isDefined(targetObjectMetadataId)
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: targetObjectMetadataId,
            flatEntityMaps: flatObjectMetadataMaps,
          })
        : undefined;

      if (isDefined(targetObjectMetadataId) && !isDefined(targetObject)) {
        throw new PageLayoutFilterException({
          message: `Object ${targetObjectMetadataId} not found`,
          code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        });
      }

      const defaultValue =
        filter.defaultValue === undefined
          ? (effectiveFilter?.defaultValue ?? null)
          : filter.defaultValue;

      return {
        id,
        type: filter.type,
        label: filter.label.trim(),
        position: filter.position,
        icon:
          filter.icon === undefined
            ? (effectiveFilter?.icon ?? null)
            : filter.icon,
        fieldMetadataId,
        fieldMetadataUniversalIdentifier:
          sourceField?.universalIdentifier ?? null,
        targetObjectMetadataId,
        targetObjectMetadataUniversalIdentifier:
          targetObject?.universalIdentifier ?? null,
        defaultValue: isDefined(defaultValue) ? { ...defaultValue } : null,
      };
    });

    const { toCreate, toUpdate, toRestoreAndUpdate, idsToRemove } =
      computeDiffBetweenObjects({
        existingObjects: existingFilters.map((flatEntity) =>
          resolveEffectiveFlatEntity({
            metadataName: 'pageLayoutFilter',
            flatEntity,
          }),
        ),
        receivedObjects: receivedFilters,
        propertiesToCompare: [
          'type',
          'label',
          'position',
          'icon',
          'fieldMetadataId',
          'targetObjectMetadataId',
          'defaultValue',
        ],
        isEntityIncluded: (filter) => filter.isActive,
      });

    const now = new Date().toISOString();
    const workspaceCustomApplicationUniversalIdentifier =
      workspaceCustomApplication.universalIdentifier;

    const flatEntityToCreate: FlatPageLayoutFilter[] = toCreate.map(
      (filter) => ({
        ...filter,
        workspaceId,
        pageLayoutId: pageLayout.id,
        pageLayoutUniversalIdentifier: pageLayout.universalIdentifier,
        applicationId: workspaceCustomApplication.id,
        applicationUniversalIdentifier:
          workspaceCustomApplicationUniversalIdentifier,
        universalIdentifier: filter.id,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        isActive: true,
        overrides: null,
      }),
    );

    const idsToRestore = new Set(toRestoreAndUpdate.map((filter) => filter.id));
    const flatEntityToUpdate = [...toUpdate, ...toRestoreAndUpdate].map(
      ({ id, ...updatedProperties }) => {
        const existingFilter = findFlatEntityByIdInFlatEntityMapsOrThrow({
          flatEntityId: id,
          flatEntityMaps: flatPageLayoutFilterMaps,
        });
        const shouldOverride = isCallerOverridingEntity({
          callerApplicationUniversalIdentifier:
            workspaceCustomApplicationUniversalIdentifier,
          entityApplicationUniversalIdentifier:
            existingFilter.applicationUniversalIdentifier,
          workspaceCustomApplicationUniversalIdentifier,
          isSystemSideEffect: false,
        });
        const { overrides, updatedEditableProperties } =
          sanitizeOverridableEntityInput({
            metadataName: 'pageLayoutFilter',
            existingFlatEntity: existingFilter,
            updatedEditableProperties: updatedProperties,
            shouldOverride,
            callerApplicationUniversalIdentifier:
              workspaceCustomApplicationUniversalIdentifier,
            workspaceCustomApplicationUniversalIdentifier,
          });
        const updatedFilter = {
          ...existingFilter,
          ...updatedEditableProperties,
          overrides,
          updatedAt: now,
        };

        if (!idsToRestore.has(id)) {
          return updatedFilter;
        }

        return dispatchIsActiveUpdateToAuthoredOverride({
          metadataName: 'pageLayoutFilter',
          flatEntity: updatedFilter,
          isActive: true,
          authorUniversalIdentifier:
            workspaceCustomApplicationUniversalIdentifier,
          workspaceCustomApplicationUniversalIdentifier,
        });
      },
    );

    const { toHardDelete, toDeactivate } = splitEntitiesByRemovalStrategy({
      metadataName: 'pageLayoutFilter',
      entitiesToRemove: idsToRemove.map((id) =>
        findFlatEntityByIdInFlatEntityMapsOrThrow({
          flatEntityId: id,
          flatEntityMaps: flatPageLayoutFilterMaps,
        }),
      ),
      workspaceCustomApplicationUniversalIdentifier,
      now,
    });

    return {
      flatEntityToCreate,
      flatEntityToUpdate: [...flatEntityToUpdate, ...toDeactivate],
      flatEntityToDelete: toHardDelete,
    };
  }
}
