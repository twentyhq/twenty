import { Injectable } from '@nestjs/common';

import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { fastDeepEqual, isDefined } from 'twenty-shared/utils';

import { type FlatEntityOperationRecord } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { isViewFieldRelationScopeReferencingField } from 'src/engine/metadata-modules/flat-view-field/utils/is-view-field-relation-scope-referencing-field.util';
import { isConditionalAvailabilityReadingDeletedField } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/utils/is-conditional-availability-reading-deleted-field.util';
import { removeOverriddenConditionalAvailabilityReadingDeletedField } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/utils/remove-overridden-conditional-availability-reading-deleted-field.util';
import { resolveFlatEntityAfterStateForSideEffect } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/resolve-flat-entity-after-state-for-side-effect.util';
import {
  type BuildSideEffectsArgs,
  MetadataSideEffectHandler,
} from 'src/engine/metadata-modules/metadata-side-effect/interfaces/base-metadata-side-effect-handler.service';
import { type MetadataSideEffectOperationsByMetadataName } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-operations-by-metadata-name.type';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

type ConditionalAvailabilityMetadataName =
  | 'pageLayoutTab'
  | 'pageLayoutWidget'
  | 'viewField';

@Injectable()
export class FieldConditionalAvailabilityOnDeleteSideEffectHandlerService extends MetadataSideEffectHandler(
  {
    operation: 'delete',
    metadataName: 'fieldMetadata',
    name: 'fieldConditionalAvailabilityOnDelete',
    description:
      'When fields are deleted, clear every visibility rule that reads one of them on page layout tabs, page layout widgets and view fields, overrides included, so no rule points at a missing field. A cleared override falls back to the rule beneath it. Items removed by the same deletion are left alone: a view field or form widget displaying a deleted field, a view field scoped on one, and anything under a deleted object, view, page layout or tab.',
  },
) {
  buildSideEffects({
    flatEntity: flatFieldMetadata,
    allFlatEntityOperationRecordByMetadataName,
    relatedFlatEntityMaps,
  }: BuildSideEffectsArgs<'fieldMetadata'>): MetadataSideEffectResult {
    const deletedFlatObjectMetadatas =
      allFlatEntityOperationRecordByMetadataName.objectMetadata
        ?.flatEntityToDelete ?? {};
    const deletedFlatFieldMetadatas = [
      flatFieldMetadata,
      ...Object.values(
        allFlatEntityOperationRecordByMetadataName.fieldMetadata
          ?.flatEntityToDelete ?? {},
      ),
    ].filter(isDefined);
    const deletedFieldMetadataUniversalIdentifiers = new Set(
      deletedFlatFieldMetadatas.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    );
    // One run covers every deleted field since the engine keeps only the first update per entity; a deleted object's layouts go with it
    const ruleFieldMetadataUniversalIdentifiers = new Set(
      deletedFlatFieldMetadatas
        .filter(
          ({ objectMetadataUniversalIdentifier }) =>
            !isDefined(
              deletedFlatObjectMetadatas[objectMetadataUniversalIdentifier],
            ),
        )
        .map(({ universalIdentifier }) => universalIdentifier),
    );

    if (ruleFieldMetadataUniversalIdentifiers.size === 0) {
      return { status: 'noop' };
    }

    const isReadingDeletedField = (
      conditionalAvailability: ConditionalEvaluationNode | null,
    ) =>
      isConditionalAvailabilityReadingDeletedField({
        conditionalAvailability,
        deletedFieldMetadataUniversalIdentifiers:
          ruleFieldMetadataUniversalIdentifiers,
      });

    const deletedObjectPageLayoutUniversalIdentifiers = new Set(
      Object.values(deletedFlatObjectMetadatas)
        .filter(isDefined)
        .flatMap(
          ({ pageLayoutUniversalIdentifiers }) =>
            pageLayoutUniversalIdentifiers,
        ),
    );

    const isPageLayoutRemovedBySameDeletion = (
      pageLayoutUniversalIdentifier: string,
    ) =>
      deletedObjectPageLayoutUniversalIdentifiers.has(
        pageLayoutUniversalIdentifier,
      ) ||
      isDefined(
        allFlatEntityOperationRecordByMetadataName.pageLayout
          ?.flatEntityToDelete[pageLayoutUniversalIdentifier],
      );

    const operations: MetadataSideEffectOperationsByMetadataName = {};

    const pageLayoutTabToUpdate = this.computeFlatEntityToUpdate({
      flatEntities: Object.values(
        relatedFlatEntityMaps.flatPageLayoutTabMaps.byUniversalIdentifier,
      ),
      pendingOperations:
        allFlatEntityOperationRecordByMetadataName.pageLayoutTab,
      isRemovedBySameDeletion: (flatPageLayoutTab) =>
        isPageLayoutRemovedBySameDeletion(
          flatPageLayoutTab.pageLayoutUniversalIdentifier,
        ),
      computeUpdatedFlatEntity: (flatPageLayoutTab) => {
        const conditionalAvailability = isReadingDeletedField(
          flatPageLayoutTab.conditionalAvailability,
        )
          ? null
          : flatPageLayoutTab.conditionalAvailability;
        const overrides = isDefined(flatPageLayoutTab.overrides)
          ? removeOverriddenConditionalAvailabilityReadingDeletedField({
              metadataName: 'pageLayoutTab',
              overrides: flatPageLayoutTab.overrides,
              deletedFieldMetadataUniversalIdentifiers:
                ruleFieldMetadataUniversalIdentifiers,
            })
          : flatPageLayoutTab.overrides;

        if (
          conditionalAvailability ===
            flatPageLayoutTab.conditionalAvailability &&
          fastDeepEqual(overrides, flatPageLayoutTab.overrides)
        ) {
          return undefined;
        }

        return { ...flatPageLayoutTab, conditionalAvailability, overrides };
      },
    });

    if (Object.keys(pageLayoutTabToUpdate).length > 0) {
      operations.pageLayoutTab = { flatEntityToUpdate: pageLayoutTabToUpdate };
    }

    const pageLayoutWidgetToUpdate = this.computeFlatEntityToUpdate({
      flatEntities: Object.values(
        relatedFlatEntityMaps.flatPageLayoutWidgetMaps.byUniversalIdentifier,
      ),
      pendingOperations:
        allFlatEntityOperationRecordByMetadataName.pageLayoutWidget,
      isRemovedBySameDeletion: (flatPageLayoutWidget) => {
        const flatPageLayoutTab =
          relatedFlatEntityMaps.flatPageLayoutTabMaps.byUniversalIdentifier[
            flatPageLayoutWidget.pageLayoutTabUniversalIdentifier
          ];

        return (
          this.isPageLayoutWidgetDisplayingDeletedField({
            flatPageLayoutWidget,
            deletedFieldMetadataUniversalIdentifiers,
          }) ||
          (isDefined(flatPageLayoutWidget.objectMetadataUniversalIdentifier) &&
            isDefined(
              deletedFlatObjectMetadatas[
                flatPageLayoutWidget.objectMetadataUniversalIdentifier
              ],
            )) ||
          isDefined(
            allFlatEntityOperationRecordByMetadataName.pageLayoutTab
              ?.flatEntityToDelete[
              flatPageLayoutWidget.pageLayoutTabUniversalIdentifier
            ],
          ) ||
          (isDefined(flatPageLayoutTab) &&
            isPageLayoutRemovedBySameDeletion(
              flatPageLayoutTab.pageLayoutUniversalIdentifier,
            ))
        );
      },
      computeUpdatedFlatEntity: (flatPageLayoutWidget) => {
        const conditionalAvailability = isReadingDeletedField(
          flatPageLayoutWidget.conditionalAvailability,
        )
          ? null
          : flatPageLayoutWidget.conditionalAvailability;
        const universalOverrides = isDefined(
          flatPageLayoutWidget.universalOverrides,
        )
          ? removeOverriddenConditionalAvailabilityReadingDeletedField({
              metadataName: 'pageLayoutWidget',
              overrides: flatPageLayoutWidget.universalOverrides,
              deletedFieldMetadataUniversalIdentifiers:
                ruleFieldMetadataUniversalIdentifiers,
            })
          : flatPageLayoutWidget.universalOverrides;

        if (
          conditionalAvailability ===
            flatPageLayoutWidget.conditionalAvailability &&
          fastDeepEqual(
            universalOverrides,
            flatPageLayoutWidget.universalOverrides,
          )
        ) {
          return undefined;
        }

        return {
          ...flatPageLayoutWidget,
          conditionalAvailability,
          universalOverrides,
        };
      },
    });

    if (Object.keys(pageLayoutWidgetToUpdate).length > 0) {
      operations.pageLayoutWidget = {
        flatEntityToUpdate: pageLayoutWidgetToUpdate,
      };
    }

    const viewFieldToUpdate = this.computeFlatEntityToUpdate({
      flatEntities: Object.values(
        relatedFlatEntityMaps.flatViewFieldMaps.byUniversalIdentifier,
      ),
      pendingOperations: allFlatEntityOperationRecordByMetadataName.viewField,
      isRemovedBySameDeletion: (flatViewField) => {
        const viewObjectMetadataUniversalIdentifier =
          relatedFlatEntityMaps.flatViewMaps.byUniversalIdentifier[
            flatViewField.viewUniversalIdentifier
          ]?.objectMetadataUniversalIdentifier;

        return (
          deletedFieldMetadataUniversalIdentifiers.has(
            flatViewField.fieldMetadataUniversalIdentifier,
          ) ||
          [...deletedFieldMetadataUniversalIdentifiers].some(
            (fieldMetadataUniversalIdentifier) =>
              isViewFieldRelationScopeReferencingField({
                universalRelationScope: flatViewField.universalRelationScope,
                fieldMetadataUniversalIdentifier,
              }),
          ) ||
          isDefined(
            allFlatEntityOperationRecordByMetadataName.view?.flatEntityToDelete[
              flatViewField.viewUniversalIdentifier
            ],
          ) ||
          (isDefined(viewObjectMetadataUniversalIdentifier) &&
            isDefined(
              deletedFlatObjectMetadatas[viewObjectMetadataUniversalIdentifier],
            ))
        );
      },
      computeUpdatedFlatEntity: (flatViewField) => {
        const conditionalAvailability = isReadingDeletedField(
          flatViewField.conditionalAvailability,
        )
          ? null
          : flatViewField.conditionalAvailability;
        const universalOverrides = isDefined(flatViewField.universalOverrides)
          ? removeOverriddenConditionalAvailabilityReadingDeletedField({
              metadataName: 'viewField',
              overrides: flatViewField.universalOverrides,
              deletedFieldMetadataUniversalIdentifiers:
                ruleFieldMetadataUniversalIdentifiers,
            })
          : flatViewField.universalOverrides;

        if (
          conditionalAvailability === flatViewField.conditionalAvailability &&
          fastDeepEqual(universalOverrides, flatViewField.universalOverrides)
        ) {
          return undefined;
        }

        return {
          ...flatViewField,
          conditionalAvailability,
          universalOverrides,
        };
      },
    });

    if (Object.keys(viewFieldToUpdate).length > 0) {
      operations.viewField = { flatEntityToUpdate: viewFieldToUpdate };
    }

    if (Object.keys(operations).length === 0) {
      return { status: 'noop' };
    }

    return { status: 'success', operations };
  }

  private isPageLayoutWidgetDisplayingDeletedField({
    flatPageLayoutWidget,
    deletedFieldMetadataUniversalIdentifiers,
  }: {
    flatPageLayoutWidget: Pick<
      MetadataUniversalFlatEntity<'pageLayoutWidget'>,
      'universalConfiguration'
    >;
    deletedFieldMetadataUniversalIdentifiers: Set<string>;
  }): boolean {
    const { universalConfiguration } = flatPageLayoutWidget;

    switch (universalConfiguration.configurationType) {
      case WidgetConfigurationType.FIELD:
      case WidgetConfigurationType.FORM_FIELD:
        return deletedFieldMetadataUniversalIdentifiers.has(
          universalConfiguration.fieldMetadataId,
        );
      default:
        return false;
    }
  }

  // Updating an entity another side effect deletes later in the same expansion would make the migration throw
  private computeFlatEntityToUpdate<
    TMetadataName extends ConditionalAvailabilityMetadataName,
  >({
    flatEntities,
    pendingOperations,
    isRemovedBySameDeletion,
    computeUpdatedFlatEntity,
  }: {
    flatEntities: (MetadataUniversalFlatEntity<TMetadataName> | undefined)[];
    pendingOperations: FlatEntityOperationRecord<TMetadataName> | undefined;
    isRemovedBySameDeletion: (
      flatEntity: MetadataUniversalFlatEntity<TMetadataName>,
    ) => boolean;
    computeUpdatedFlatEntity: (
      flatEntity: MetadataUniversalFlatEntity<TMetadataName>,
    ) => MetadataUniversalFlatEntity<TMetadataName> | undefined;
  }): Record<string, MetadataUniversalFlatEntity<TMetadataName>> {
    const flatEntityToUpdate: Record<
      string,
      MetadataUniversalFlatEntity<TMetadataName>
    > = {};

    for (const existingFlatEntity of flatEntities) {
      if (!isDefined(existingFlatEntity)) {
        continue;
      }

      const flatEntity = resolveFlatEntityAfterStateForSideEffect({
        universalIdentifier: existingFlatEntity.universalIdentifier,
        flatEntityOperations: pendingOperations,
        existingFlatEntity,
      });

      if (!isDefined(flatEntity)) {
        continue;
      }

      const updatedFlatEntity = computeUpdatedFlatEntity(flatEntity);

      if (
        isDefined(updatedFlatEntity) &&
        !isRemovedBySameDeletion(flatEntity)
      ) {
        flatEntityToUpdate[flatEntity.universalIdentifier] = updatedFlatEntity;
      }
    }

    return flatEntityToUpdate;
  }
}
