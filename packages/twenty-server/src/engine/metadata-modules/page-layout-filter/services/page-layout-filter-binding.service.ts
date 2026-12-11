import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import groupBy from 'lodash.groupby';
import { RelationType } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { splitEntitiesByRemovalStrategy } from 'src/engine/metadata-modules/flat-entity/utils/split-entities-by-removal-strategy.util';
import { isRelationUniversalFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-relation-universal-flat-field-metadata-of-type.util';
import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';
import { getPageLayoutFilterBindingValidationMessage } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/utils/get-page-layout-filter-binding-validation-message.util';
import { type FlatPageLayoutTab } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { dispatchIsActiveUpdateToAuthoredOverride } from 'src/engine/metadata-modules/overrides/utils/dispatch-is-active-update-to-authored-override.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { type UpdatePageLayoutFilterInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/update-page-layout-filter.input';
import {
  PageLayoutFilterException,
  PageLayoutFilterExceptionCode,
} from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { getActivePageLayoutFilterBindingsWithValidTarget } from 'src/engine/metadata-modules/page-layout-filter/utils/get-active-page-layout-filter-bindings-with-valid-target.util';
import { getPageLayoutFilterBindings } from 'src/engine/metadata-modules/page-layout-filter/utils/get-page-layout-filter-bindings.util';
import { type UpdatePageLayoutTabWithWidgetsInput } from 'src/engine/metadata-modules/page-layout-tab/dtos/inputs/update-page-layout-tab-with-widgets.input';

@Injectable()
export class PageLayoutFilterBindingService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async computeOperationsOrThrow({
    workspaceId,
    workspaceCustomApplication,
    pageLayoutId,
    filters,
    createdFilters,
    tabs,
    changedTabs,
    changedWidgets,
    flatPageLayoutTabMaps,
    flatPageLayoutWidgetMaps,
    flatFieldMetadataMaps,
  }: {
    workspaceId: string;
    workspaceCustomApplication: Pick<
      FlatApplication,
      'id' | 'universalIdentifier'
    >;
    pageLayoutId: string;
    filters: Pick<
      UpdatePageLayoutFilterInput,
      'id' | 'type' | 'targetObjectMetadataId' | 'bindings'
    >[];
    createdFilters: FlatEntityToCreateDeleteUpdate<'pageLayoutFilter'>['flatEntityToCreate'];
    tabs: Pick<UpdatePageLayoutTabWithWidgetsInput, 'id' | 'widgets'>[];
    changedTabs: FlatPageLayoutTab[];
    changedWidgets: FlatPageLayoutWidget[];
  } & Pick<
    AllFlatEntityMaps,
    | 'flatPageLayoutWidgetMaps'
    | 'flatPageLayoutTabMaps'
    | 'flatFieldMetadataMaps'
  >): Promise<
    FlatEntityToCreateDeleteUpdate<'pageLayoutFilterBinding'> | undefined
  > {
    const filtersWithBindings = filters.flatMap(
      ({ id, type, targetObjectMetadataId, bindings }) =>
        isDefined(bindings)
          ? [{ id, type, targetObjectMetadataId, bindings }]
          : [],
    );

    if (!isNonEmptyArray(filtersWithBindings)) {
      return undefined;
    }

    const { flatPageLayoutFilterMaps, flatPageLayoutFilterBindingMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatPageLayoutFilterMaps',
            'flatPageLayoutFilterBindingMaps',
          ],
        },
      );
    const filterIds = filtersWithBindings.map(({ id }) => id.toLowerCase());
    const existingBindingsByFilterId = groupBy(
      getPageLayoutFilterBindings({
        flatPageLayoutFilterBindingMaps,
        filterIds,
      }),
      'pageLayoutFilterId',
    );
    const visibleBindingIds = new Set(
      getActivePageLayoutFilterBindingsWithValidTarget({
        filterIds,
        flatPageLayoutFilterBindingMaps,
        flatEntityMaps: {
          flatFieldMetadataMaps,
          flatPageLayoutFilterMaps,
          flatPageLayoutTabMaps,
          flatPageLayoutWidgetMaps,
        },
      }).map(({ id }) => id),
    );
    const tabIdByWidgetId = new Map(
      tabs.flatMap(({ id, widgets }) =>
        widgets.map<[string, string]>((widget) => [
          widget.id.toLowerCase(),
          id.toLowerCase(),
        ]),
      ),
    );
    const changedWidgetsById = new Map(
      changedWidgets.map((widget) => [widget.id.toLowerCase(), widget]),
    );
    const changedTabsById = new Map(
      changedTabs.map((tab) => [tab.id.toLowerCase(), tab]),
    );
    const createdFilterUniversalIdentifierById = new Map(
      createdFilters.flatMap(({ id, universalIdentifier }) =>
        isDefined(id) ? [[id, universalIdentifier] as const] : [],
      ),
    );
    const flatEntityToCreate: FlatPageLayoutFilterBinding[] = [];
    const flatEntityToUpdate: FlatPageLayoutFilterBinding[] = [];
    const bindingsToRemove: FlatPageLayoutFilterBinding[] = [];
    const now = new Date().toISOString();
    const {
      id: applicationId,
      universalIdentifier: applicationUniversalIdentifier,
    } = workspaceCustomApplication;

    for (const {
      id,
      type,
      targetObjectMetadataId: targetObjectMetadataIdInput,
      bindings,
    } of filtersWithBindings) {
      const filterId = id.toLowerCase();
      const filterUniversalIdentifier =
        flatPageLayoutFilterMaps.universalIdentifierById[filterId] ??
        createdFilterUniversalIdentifierById.get(filterId);
      const savedFilter = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: filterId,
        flatEntityMaps: flatPageLayoutFilterMaps,
      });
      // A saved filter's target object cannot change, so only a new one takes it from the input.
      const targetObjectMetadataId = isDefined(savedFilter)
        ? savedFilter.targetObjectMetadataId
        : (targetObjectMetadataIdInput?.toLowerCase() ?? null);

      if (!isDefined(filterUniversalIdentifier)) {
        throw new PageLayoutFilterException({
          message: `Filter ${filterId} is neither saved nor created by this update`,
          code: PageLayoutFilterExceptionCode.PAGE_LAYOUT_FILTER_NOT_FOUND,
        });
      }

      const existingBindingsByWidgetId = new Map(
        (existingBindingsByFilterId[filterId] ?? []).map((binding) => [
          binding.pageLayoutWidgetId,
          binding,
        ]),
      );

      for (const binding of bindings) {
        const widgetId = binding.pageLayoutWidgetId.toLowerCase();
        const fieldId = binding.fieldMetadataId.toLowerCase();
        const existingBinding = existingBindingsByWidgetId.get(widgetId);

        existingBindingsByWidgetId.delete(widgetId);

        const rawWidget =
          changedWidgetsById.get(widgetId) ??
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: widgetId,
            flatEntityMaps: flatPageLayoutWidgetMaps,
          });
        const widget = isDefined(rawWidget)
          ? resolveEffectiveFlatEntity({
              metadataName: 'pageLayoutWidget',
              flatEntity: rawWidget,
            })
          : undefined;
        const tabId = tabIdByWidgetId.get(widgetId);
        let rawTab: FlatPageLayoutTab | undefined;

        if (
          isDefined(tabId) &&
          widget?.pageLayoutTabId.toLowerCase() === tabId
        ) {
          rawTab =
            changedTabsById.get(tabId) ??
            findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: tabId,
              flatEntityMaps: flatPageLayoutTabMaps,
            });
        }

        const tab = isDefined(rawTab)
          ? resolveEffectiveFlatEntity({
              metadataName: 'pageLayoutTab',
              flatEntity: rawTab,
            })
          : undefined;

        // The migration reconciles a saved binding against the updated widget.
        if (
          isDefined(existingBinding) &&
          existingBinding.fieldMetadataId === fieldId &&
          tab?.pageLayoutId === pageLayoutId &&
          resolveEffectiveFlatEntityProperty({
            metadataName: 'pageLayoutFilterBinding',
            flatEntity: existingBinding,
            property: 'isActive',
          })
        ) {
          continue;
        }

        const field = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: fieldId,
          flatEntityMaps: flatFieldMetadataMaps,
        });

        const validationMessage = getPageLayoutFilterBindingValidationMessage({
          filter: { pageLayoutId, type, targetObjectMetadataId },
          widget,
          tab,
          field: isDefined(field)
            ? {
                objectMetadataId: field.objectMetadataId,
                type: field.type,
                isActive: resolveEffectiveFlatEntityProperty({
                  metadataName: 'fieldMetadata',
                  flatEntity: field,
                  property: 'isActive',
                }),
                isManyToOneRelation: isRelationUniversalFlatFieldMetadataOfType(
                  {
                    flatFieldMetadata: field,
                    relationType: RelationType.MANY_TO_ONE,
                  },
                ),
                relationTargetObjectMetadataId:
                  field.relationTargetObjectMetadataId,
              }
            : undefined,
        });

        if (
          isDefined(validationMessage) ||
          !isDefined(widget) ||
          !isDefined(field)
        ) {
          throw new PageLayoutFilterException({
            message: 'Invalid page layout filter binding target',
            code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
            userFriendlyMessage: validationMessage,
          });
        }

        if (!isDefined(existingBinding)) {
          const bindingId = v4();

          flatEntityToCreate.push({
            id: bindingId,
            universalIdentifier: bindingId,
            workspaceId,
            pageLayoutFilterId: filterId,
            pageLayoutFilterUniversalIdentifier: filterUniversalIdentifier,
            pageLayoutWidgetId: widgetId,
            pageLayoutWidgetUniversalIdentifier: widget.universalIdentifier,
            fieldMetadataId: field.id,
            fieldMetadataUniversalIdentifier: field.universalIdentifier,
            relationTargetFieldMetadataId: null,
            relationTargetFieldMetadataUniversalIdentifier: null,
            subFieldName: null,
            applicationId,
            applicationUniversalIdentifier,
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
            isActive: true,
            overrides: null,
          });

          continue;
        }

        if (
          existingBinding.fieldMetadataId !== field.id &&
          existingBinding.applicationUniversalIdentifier !==
            applicationUniversalIdentifier
        ) {
          throw new PageLayoutFilterException({
            message: 'An app-owned filter binding cannot change its field',
            code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
            userFriendlyMessage: msg`The app that owns this filter binding must change its field.`,
          });
        }

        flatEntityToUpdate.push(
          dispatchIsActiveUpdateToAuthoredOverride({
            metadataName: 'pageLayoutFilterBinding',
            flatEntity: {
              ...existingBinding,
              fieldMetadataId: field.id,
              fieldMetadataUniversalIdentifier: field.universalIdentifier,
              relationTargetFieldMetadataId: null,
              relationTargetFieldMetadataUniversalIdentifier: null,
              subFieldName: null,
              updatedAt: now,
            },
            isActive: true,
            authorUniversalIdentifier: applicationUniversalIdentifier,
            workspaceCustomApplicationUniversalIdentifier:
              applicationUniversalIdentifier,
          }),
        );
      }

      bindingsToRemove.push(
        ...Array.from(existingBindingsByWidgetId.values()).filter(({ id }) =>
          visibleBindingIds.has(id),
        ),
      );
    }

    const { toHardDelete, toDeactivate } = splitEntitiesByRemovalStrategy({
      metadataName: 'pageLayoutFilterBinding',
      entitiesToRemove: bindingsToRemove,
      workspaceCustomApplicationUniversalIdentifier:
        applicationUniversalIdentifier,
      now,
    });

    return {
      flatEntityToCreate,
      flatEntityToUpdate: [...flatEntityToUpdate, ...toDeactivate],
      flatEntityToDelete: toHardDelete,
    };
  }
}
