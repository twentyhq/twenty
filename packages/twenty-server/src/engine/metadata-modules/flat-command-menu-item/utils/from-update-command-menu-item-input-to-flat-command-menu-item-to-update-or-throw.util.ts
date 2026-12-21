import { isDefined } from 'twenty-shared/utils';

import {
  CommandMenuItemException,
  CommandMenuItemExceptionCode,
} from 'src/engine/metadata-modules/command-menu-item/command-menu-item.exception';
import { type UpdateCommandMenuItemInput } from 'src/engine/metadata-modules/command-menu-item/dtos/update-command-menu-item.input';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { resolveEntityRelationUniversalIdentifiers } from 'src/engine/metadata-modules/flat-entity/utils/resolve-entity-relation-universal-identifiers.util';
import { FLAT_COMMAND_MENU_ITEM_EDITABLE_PROPERTIES } from 'src/engine/metadata-modules/flat-command-menu-item/constants/flat-command-menu-item-editable-properties.constant';
import { type FlatCommandMenuItemMaps } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item-maps.type';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { dropOrphanedAvailabilityCoreObjectNameInCommandMenuItemOverrides } from 'src/engine/metadata-modules/flat-command-menu-item/utils/drop-orphaned-availability-core-object-name-in-command-menu-item-overrides.util';
import { fromCommandMenuItemOverridesToUniversalOverrides } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-overrides-to-universal-overrides.util';
import { isCallerOverridingEntity } from 'src/engine/metadata-modules/overrides/utils/is-caller-overriding-entity.util';
import { sanitizeOverridableEntityInput } from 'src/engine/metadata-modules/overrides/utils/sanitize-overridable-entity-input.util';
import { mergeUpdateInExistingRecord } from 'src/utils/merge-update-in-existing-record.util';

export const fromUpdateCommandMenuItemInputToFlatCommandMenuItemToUpdateOrThrow =
  ({
    flatCommandMenuItemMaps,
    updateCommandMenuItemInput,
    flatObjectMetadataMaps,
    flatPageLayoutMaps,
    callerApplicationUniversalIdentifier,
    workspaceCustomApplicationUniversalIdentifier,
  }: {
    flatCommandMenuItemMaps: FlatCommandMenuItemMaps;
    updateCommandMenuItemInput: UpdateCommandMenuItemInput;
    callerApplicationUniversalIdentifier: string;
    workspaceCustomApplicationUniversalIdentifier: string;
  } & Pick<
    AllFlatEntityMaps,
    'flatObjectMetadataMaps' | 'flatPageLayoutMaps'
  >): FlatCommandMenuItem => {
    const existingFlatCommandMenuItem = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: updateCommandMenuItemInput.id,
      flatEntityMaps: flatCommandMenuItemMaps,
    });

    if (!isDefined(existingFlatCommandMenuItem)) {
      throw new CommandMenuItemException(
        'Command menu item not found',
        CommandMenuItemExceptionCode.COMMAND_MENU_ITEM_NOT_FOUND,
      );
    }

    const {
      id: _id,
      availabilityCoreObjectName: _availabilityCoreObjectName,
      ...inputUpdates
    } = updateCommandMenuItemInput;

    // An item has a single availability target; setting one clears the other, overrides included.
    const updates = {
      ...inputUpdates,
      ...(isDefined(inputUpdates.availabilityObjectMetadataId) &&
      !isDefined(inputUpdates.availabilityNativePageKey)
        ? { availabilityNativePageKey: null }
        : {}),
      ...(isDefined(inputUpdates.availabilityNativePageKey) &&
      !isDefined(inputUpdates.availabilityObjectMetadataId)
        ? { availabilityObjectMetadataId: null }
        : {}),
    };

    const shouldOverride = isCallerOverridingEntity({
      callerApplicationUniversalIdentifier,
      entityApplicationUniversalIdentifier:
        existingFlatCommandMenuItem.applicationUniversalIdentifier,
      workspaceCustomApplicationUniversalIdentifier,
      isSystemSideEffect: existingFlatCommandMenuItem.isSystemSideEffect,
    });

    if (
      shouldOverride &&
      updateCommandMenuItemInput.conditionalAvailability !== undefined
    ) {
      throw new CommandMenuItemException(
        'Cannot set a rule on a command owned by another application',
        CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
      );
    }

    const { overrides: sanitizedOverrides, updatedEditableProperties } =
      sanitizeOverridableEntityInput({
        metadataName: 'commandMenuItem',
        existingFlatEntity: existingFlatCommandMenuItem,
        updatedEditableProperties: updates,
        shouldOverride,
        callerApplicationUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier,
      });

    const overrides =
      dropOrphanedAvailabilityCoreObjectNameInCommandMenuItemOverrides(
        sanitizedOverrides,
      );

    const mergedRecord = mergeUpdateInExistingRecord({
      existing: existingFlatCommandMenuItem,
      properties: [...FLAT_COMMAND_MENU_ITEM_EDITABLE_PROPERTIES],
      update: updatedEditableProperties,
    });

    const flatCommandMenuItemToUpdate: FlatCommandMenuItem = {
      ...mergedRecord,
      overrides,
      updatedAt: new Date().toISOString(),
    };

    if (updatedEditableProperties.availabilityObjectMetadataId !== undefined) {
      const { availabilityObjectMetadataUniversalIdentifier } =
        resolveEntityRelationUniversalIdentifiers({
          metadataName: 'commandMenuItem',
          foreignKeyValues: {
            availabilityObjectMetadataId:
              mergedRecord.availabilityObjectMetadataId,
          },
          flatEntityMaps: { flatObjectMetadataMaps },
        });

      flatCommandMenuItemToUpdate.availabilityObjectMetadataUniversalIdentifier =
        availabilityObjectMetadataUniversalIdentifier;
    }

    if (isDefined(updatedEditableProperties.conditionalAvailability)) {
      flatCommandMenuItemToUpdate.conditionalAvailabilityExpression = null;
    }

    if (updatedEditableProperties.pageLayoutId !== undefined) {
      const { pageLayoutUniversalIdentifier } =
        resolveEntityRelationUniversalIdentifiers({
          metadataName: 'commandMenuItem',
          foreignKeyValues: {
            pageLayoutId: mergedRecord.pageLayoutId,
          },
          flatEntityMaps: { flatPageLayoutMaps },
        });

      flatCommandMenuItemToUpdate.pageLayoutUniversalIdentifier =
        pageLayoutUniversalIdentifier;
    }

    if (isDefined(overrides)) {
      flatCommandMenuItemToUpdate.universalOverrides =
        fromCommandMenuItemOverridesToUniversalOverrides({
          overrides,
          objectMetadataUniversalIdentifierById:
            flatObjectMetadataMaps.universalIdentifierById,
          pageLayoutUniversalIdentifierById:
            flatPageLayoutMaps.universalIdentifierById,
        });
    } else {
      flatCommandMenuItemToUpdate.universalOverrides = null;
    }

    return flatCommandMenuItemToUpdate;
  };
