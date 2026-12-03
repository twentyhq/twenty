import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import groupBy from 'lodash.groupby';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { splitEntitiesByRemovalStrategy } from 'src/engine/metadata-modules/flat-entity/utils/split-entities-by-removal-strategy.util';
import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';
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
import { getPageLayoutFilterBindings } from 'src/engine/metadata-modules/page-layout-filter/utils/get-page-layout-filter-bindings.util';
import { validatePageLayoutFilterBindingOrThrow } from 'src/engine/metadata-modules/page-layout-filter/utils/validate-page-layout-filter-binding-or-throw.util';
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
    filters: Pick<UpdatePageLayoutFilterInput, 'id' | 'bindings'>[];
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
    const filtersWithBindings = filters.flatMap(({ id, bindings }) =>
      isDefined(bindings) ? [{ id, bindings }] : [],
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
    const existingBindingsByFilterId = groupBy(
      getPageLayoutFilterBindings({
        flatPageLayoutFilterBindingMaps,
        filterIds: filtersWithBindings.map(({ id }) => id.toLowerCase()),
      }),
      'pageLayoutFilterId',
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
    const flatEntityToCreate: FlatPageLayoutFilterBinding[] = [];
    const flatEntityToUpdate: FlatPageLayoutFilterBinding[] = [];
    const bindingsToRemove: FlatPageLayoutFilterBinding[] = [];
    const now = new Date().toISOString();
    const {
      id: applicationId,
      universalIdentifier: applicationUniversalIdentifier,
    } = workspaceCustomApplication;

    for (const { id, bindings } of filtersWithBindings) {
      const filterId = id.toLowerCase();
      const existingBindingsByWidgetId = new Map(
        (existingBindingsByFilterId[filterId] ?? []).map((binding) => [
          binding.pageLayoutWidgetId,
          binding,
        ]),
      );

      for (const binding of bindings) {
        const widgetId = binding.pageLayoutWidgetId.toLowerCase();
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
        const rawTab = isDefined(tabId)
          ? (changedTabsById.get(tabId) ??
            findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: tabId,
              flatEntityMaps: flatPageLayoutTabMaps,
            }))
          : undefined;
        const tab = isDefined(rawTab)
          ? resolveEffectiveFlatEntity({
              metadataName: 'pageLayoutTab',
              flatEntity: rawTab,
            })
          : undefined;
        const field = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: binding.fieldMetadataId.toLowerCase(),
          flatEntityMaps: flatFieldMetadataMaps,
        });

        if (
          !isDefined(widget) ||
          !widget.isActive ||
          isDefined(widget.deletedAt) ||
          widget.pageLayoutTabId.toLowerCase() !== tabId ||
          !isDefined(tab) ||
          !tab.isActive ||
          isDefined(tab.deletedAt) ||
          !isDefined(field) ||
          !resolveEffectiveFlatEntityProperty({
            metadataName: 'fieldMetadata',
            flatEntity: field,
            property: 'isActive',
          })
        ) {
          throw new PageLayoutFilterException({
            message:
              'Filter binding must reference a widget on this layout and an active field',
            code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
            userFriendlyMessage: msg`Choose a widget on this layout and an active field.`,
          });
        }

        validatePageLayoutFilterBindingOrThrow({
          filterPageLayoutId: pageLayoutId,
          widgetPageLayoutId: tab.pageLayoutId,
          widgetType: widget.type,
          widgetObjectMetadataId:
            widget.objectMetadataId?.toLowerCase() ?? null,
          fieldObjectMetadataId: field.objectMetadataId,
          fieldType: field.type,
        });

        const existingBinding = existingBindingsByWidgetId.get(widgetId);

        existingBindingsByWidgetId.delete(widgetId);

        if (!isDefined(existingBinding)) {
          const bindingId = v4();

          flatEntityToCreate.push({
            id: bindingId,
            universalIdentifier: bindingId,
            workspaceId,
            pageLayoutFilterId: filterId,
            pageLayoutFilterUniversalIdentifier:
              flatPageLayoutFilterMaps.universalIdentifierById[filterId] ??
              filterId,
            pageLayoutWidgetId: widgetId,
            pageLayoutWidgetUniversalIdentifier: widget.universalIdentifier,
            fieldMetadataId: field.id,
            fieldMetadataUniversalIdentifier: field.universalIdentifier,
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

        const effectiveBinding = resolveEffectiveFlatEntity({
          metadataName: 'pageLayoutFilterBinding',
          flatEntity: existingBinding,
        });

        if (
          effectiveBinding.isActive &&
          existingBinding.fieldMetadataId === field.id
        ) {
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
        ...Array.from(existingBindingsByWidgetId.values()).filter(
          (flatEntity) =>
            resolveEffectiveFlatEntity({
              metadataName: 'pageLayoutFilterBinding',
              flatEntity,
            }).isActive,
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
