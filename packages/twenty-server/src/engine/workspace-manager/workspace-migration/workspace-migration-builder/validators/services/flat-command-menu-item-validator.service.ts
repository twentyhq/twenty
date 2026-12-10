import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type ConditionalEvaluationNode,
  validateConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { doNotTranslate } from 'twenty-shared/i18n';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined, isNativePageKey } from 'twenty-shared/utils';

import { CommandMenuItemExceptionCode } from 'src/engine/metadata-modules/command-menu-item/command-menu-item.exception';
import { isObjectMetadataCommandMenuItemPayload } from 'src/engine/metadata-modules/command-menu-item/utils/is-object-metadata-command-menu-item-payload.util';
import { type PathCommandMenuItemPayload } from 'src/engine/metadata-modules/command-menu-item/dtos/types/path-command-menu-item-payload.type';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { type UniversalFlatCommandMenuItem } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-command-menu-item.type';

@Injectable()
export class FlatCommandMenuItemValidatorService {
  public validateFlatCommandMenuItemCreation({
    flatEntityToValidate: flatCommandMenuItem,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatObjectMetadataMaps,
      flatCommandMenuItemMaps: optimisticFlatCommandMenuItemMaps,
    },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.commandMenuItem
  >): FailedFlatEntityValidation<'commandMenuItem', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatCommandMenuItem.universalIdentifier,
      },
      metadataName: 'commandMenuItem',
      type: 'create',
    });

    if (!isNonEmptyString(flatCommandMenuItem.label)) {
      validationResult.errors.push({
        code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
        message: t`Label is required`,
        userFriendlyMessage: msg`Label is required`,
      });
    }

    if (!isDefined(flatCommandMenuItem.engineComponentKey)) {
      validationResult.errors.push({
        code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
        message: t`engineComponentKey is required`,
        userFriendlyMessage: msg`Engine component key is required`,
      });
    }

    this.validateEngineComponentKeyCoherence({
      engineComponentKey: flatCommandMenuItem.engineComponentKey,
      workflowVersionId: flatCommandMenuItem.workflowVersionId,
      coreWorkflowVersionId: flatCommandMenuItem.coreWorkflowVersionId,
      frontComponentUniversalIdentifier:
        flatCommandMenuItem.frontComponentUniversalIdentifier,
      payload: flatCommandMenuItem.payload,
      navigationTargetObjectMetadataUniversalIdentifier:
        flatCommandMenuItem.navigationTargetObjectMetadataUniversalIdentifier,
      validationResult,
    });

    if (
      isDefined(
        findFlatEntityByUniversalIdentifier({
          universalIdentifier: flatCommandMenuItem.universalIdentifier,
          flatEntityMaps: optimisticFlatCommandMenuItemMaps,
        }),
      )
    ) {
      validationResult.errors.push({
        code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
        message: t`Command menu item with same universal identifier already exists`,
        userFriendlyMessage: msg`Command menu item already exists`,
      });
    }

    this.validateNavigationTarget({
      navigationTargetObjectMetadataUniversalIdentifier:
        flatCommandMenuItem.navigationTargetObjectMetadataUniversalIdentifier,
      flatObjectMetadataMaps,
      validationResult,
    });

    this.validateAvailabilityTarget({
      availabilityObjectMetadataUniversalIdentifier:
        flatCommandMenuItem.availabilityObjectMetadataUniversalIdentifier,
      availabilityNativePageKey: flatCommandMenuItem.availabilityNativePageKey,
      validationResult,
    });

    this.validateConditionalRules({
      rules: [
        flatCommandMenuItem.conditionalAvailability,
        flatCommandMenuItem.conditionalPinned,
      ],
      validationResult,
    });

    return validationResult;
  }

  public validateFlatCommandMenuItemDeletion({
    flatEntityToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatCommandMenuItemMaps: optimisticFlatCommandMenuItemMaps,
    },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.commandMenuItem
  >): FailedFlatEntityValidation<'commandMenuItem', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatEntityToValidate.universalIdentifier,
      },
      metadataName: 'commandMenuItem',
      type: 'delete',
    });

    const existingCommandMenuItem = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatEntityToValidate.universalIdentifier,
      flatEntityMaps: optimisticFlatCommandMenuItemMaps,
    });

    if (!isDefined(existingCommandMenuItem)) {
      validationResult.errors.push({
        code: CommandMenuItemExceptionCode.COMMAND_MENU_ITEM_NOT_FOUND,
        message: t`Command menu item not found`,
        userFriendlyMessage: msg`Command menu item not found`,
      });
    }

    return validationResult;
  }

  public validateFlatCommandMenuItemUpdate({
    universalIdentifier,
    flatEntityUpdate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatCommandMenuItemMaps: optimisticFlatCommandMenuItemMaps,
      flatObjectMetadataMaps,
    },
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.commandMenuItem
  >): FailedFlatEntityValidation<'commandMenuItem', 'update'> {
    const fromFlatCommandMenuItem = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatCommandMenuItemMaps,
    });

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'commandMenuItem',
      type: 'update',
    });

    if (!isDefined(fromFlatCommandMenuItem)) {
      validationResult.errors.push({
        code: CommandMenuItemExceptionCode.COMMAND_MENU_ITEM_NOT_FOUND,
        message: t`Command menu item not found`,
        userFriendlyMessage: msg`Command menu item not found`,
      });

      return validationResult;
    }

    const labelUpdate = flatEntityUpdate.label;

    if (isDefined(labelUpdate) && !isNonEmptyString(labelUpdate)) {
      validationResult.errors.push({
        code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
        message: t`Label is required`,
        userFriendlyMessage: msg`Label is required`,
      });
    }

    const engineComponentKey =
      flatEntityUpdate.engineComponentKey ??
      fromFlatCommandMenuItem.engineComponentKey;

    const payload =
      flatEntityUpdate.payload !== undefined
        ? flatEntityUpdate.payload
        : fromFlatCommandMenuItem.payload;

    const navigationTargetObjectMetadataUniversalIdentifier =
      flatEntityUpdate.navigationTargetObjectMetadataUniversalIdentifier !==
      undefined
        ? flatEntityUpdate.navigationTargetObjectMetadataUniversalIdentifier
        : fromFlatCommandMenuItem.navigationTargetObjectMetadataUniversalIdentifier;

    this.validateEngineComponentKeyCoherence({
      engineComponentKey,
      workflowVersionId: fromFlatCommandMenuItem.workflowVersionId,
      coreWorkflowVersionId: fromFlatCommandMenuItem.coreWorkflowVersionId,
      frontComponentUniversalIdentifier:
        fromFlatCommandMenuItem.frontComponentUniversalIdentifier,
      payload,
      navigationTargetObjectMetadataUniversalIdentifier,
      validationResult,
    });

    this.validateNavigationTarget({
      navigationTargetObjectMetadataUniversalIdentifier,
      flatObjectMetadataMaps,
      validationResult,
    });

    const isAvailabilityTargetUpdated =
      flatEntityUpdate.availabilityObjectMetadataUniversalIdentifier !==
        undefined || flatEntityUpdate.availabilityNativePageKey !== undefined;

    if (isAvailabilityTargetUpdated) {
      this.validateAvailabilityTarget({
        availabilityObjectMetadataUniversalIdentifier:
          flatEntityUpdate.availabilityObjectMetadataUniversalIdentifier !==
          undefined
            ? flatEntityUpdate.availabilityObjectMetadataUniversalIdentifier
            : fromFlatCommandMenuItem.availabilityObjectMetadataUniversalIdentifier,
        availabilityNativePageKey:
          flatEntityUpdate.availabilityNativePageKey !== undefined
            ? flatEntityUpdate.availabilityNativePageKey
            : fromFlatCommandMenuItem.availabilityNativePageKey,
        validationResult,
      });
    }

    this.validateConditionalRules({
      rules: [
        flatEntityUpdate.conditionalAvailability,
        flatEntityUpdate.conditionalPinned,
      ],
      validationResult,
    });

    return validationResult;
  }

  private validateConditionalRules({
    rules,
    validationResult,
  }: {
    rules: (ConditionalEvaluationNode | null | undefined)[];
    validationResult: Pick<
      FailedFlatEntityValidation<'commandMenuItem', 'create' | 'update'>,
      'errors'
    >;
  }) {
    for (const rule of rules) {
      const ruleValidationResult = validateConditionalEvaluationNode({
        node: rule,
        metadataName: 'commandMenuItem',
      });

      if (!ruleValidationResult.isValid) {
        const untranslatedErrorMessage = doNotTranslate(
          ruleValidationResult.errorMessage,
        );

        validationResult.errors.push({
          code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
          message: t`Invalid command menu item rule: ${untranslatedErrorMessage}`,
          userFriendlyMessage: msg`Command menu item rule cannot be read`,
          value: ruleValidationResult,
        });
      }
    }
  }

  private validateAvailabilityTarget({
    availabilityObjectMetadataUniversalIdentifier,
    availabilityNativePageKey,
    validationResult,
  }: Pick<
    UniversalFlatCommandMenuItem,
    | 'availabilityObjectMetadataUniversalIdentifier'
    | 'availabilityNativePageKey'
  > & {
    validationResult: FailedFlatEntityValidation<
      'commandMenuItem',
      'create' | 'update'
    >;
  }) {
    if (!isDefined(availabilityNativePageKey)) {
      return;
    }

    if (!isNativePageKey(availabilityNativePageKey)) {
      validationResult.errors.push({
        code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
        message: t`Unknown availabilityNativePageKey ${availabilityNativePageKey}`,
        userFriendlyMessage: msg`Unknown native page for this command menu item`,
      });
    }

    if (isDefined(availabilityObjectMetadataUniversalIdentifier)) {
      validationResult.errors.push({
        code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
        message: t`A command menu item cannot target both an object and a native page`,
        userFriendlyMessage: msg`A command menu item cannot target both an object and a native page`,
      });
    }
  }

  private validateNavigationTarget({
    navigationTargetObjectMetadataUniversalIdentifier,
    flatObjectMetadataMaps,
    validationResult,
  }: {
    navigationTargetObjectMetadataUniversalIdentifier: string | null;
    flatObjectMetadataMaps: UniversalFlatEntityValidationArgs<
      typeof ALL_METADATA_NAME.commandMenuItem
    >['optimisticFlatEntityMapsAndRelatedFlatEntityMaps']['flatObjectMetadataMaps'];
    validationResult: FailedFlatEntityValidation<
      'commandMenuItem',
      'create' | 'update'
    >;
  }): void {
    if (!isDefined(navigationTargetObjectMetadataUniversalIdentifier)) {
      return;
    }

    const navigationTargetFlatObjectMetadata =
      findFlatEntityByUniversalIdentifier({
        universalIdentifier: navigationTargetObjectMetadataUniversalIdentifier,
        flatEntityMaps: flatObjectMetadataMaps,
      });

    if (!isDefined(navigationTargetFlatObjectMetadata)) {
      validationResult.errors.push({
        code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
        message: t`Navigation target object metadata not found`,
        userFriendlyMessage: msg`Navigation target object not found`,
      });
    }
  }

  private validateEngineComponentKeyCoherence({
    engineComponentKey,
    workflowVersionId,
    coreWorkflowVersionId,
    frontComponentUniversalIdentifier,
    payload,
    navigationTargetObjectMetadataUniversalIdentifier,
    validationResult,
  }: {
    engineComponentKey: EngineComponentKey | null;
    workflowVersionId: string | null;
    coreWorkflowVersionId: string | null;
    frontComponentUniversalIdentifier: string | null;
    payload: PathCommandMenuItemPayload | null;
    navigationTargetObjectMetadataUniversalIdentifier: string | null;
    validationResult: FailedFlatEntityValidation<
      'commandMenuItem',
      'create' | 'update'
    >;
  }): void {
    if (!isDefined(engineComponentKey)) {
      return;
    }

    switch (engineComponentKey) {
      case EngineComponentKey.TRIGGER_WORKFLOW_VERSION: {
        if (
          !isNonEmptyString(workflowVersionId) &&
          !isNonEmptyString(coreWorkflowVersionId)
        ) {
          validationResult.errors.push({
            code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
            message: t`workflowVersionId is required when engineComponentKey is TRIGGER_WORKFLOW_VERSION`,
            userFriendlyMessage: msg`Workflow version is required for workflow trigger items`,
          });
        }

        if (isNonEmptyString(frontComponentUniversalIdentifier)) {
          validationResult.errors.push({
            code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
            message: t`frontComponentId must not be set when engineComponentKey is TRIGGER_WORKFLOW_VERSION`,
            userFriendlyMessage: msg`Front component must not be set for workflow trigger items`,
          });
        }

        break;
      }
      case EngineComponentKey.FRONT_COMPONENT_RENDERER: {
        if (!isNonEmptyString(frontComponentUniversalIdentifier)) {
          validationResult.errors.push({
            code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
            message: t`frontComponentId is required when engineComponentKey is FRONT_COMPONENT_RENDERER`,
            userFriendlyMessage: msg`Front component is required for front component renderer items`,
          });
        }

        if (
          isNonEmptyString(workflowVersionId) ||
          isNonEmptyString(coreWorkflowVersionId)
        ) {
          validationResult.errors.push({
            code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
            message: t`workflowVersionId must not be set when engineComponentKey is FRONT_COMPONENT_RENDERER`,
            userFriendlyMessage: msg`Workflow version must not be set for front component renderer items`,
          });
        }

        break;
      }
      case EngineComponentKey.NAVIGATION: {
        this.validateNavigationPayload({
          payload,
          navigationTargetObjectMetadataUniversalIdentifier,
          validationResult,
        });

        if (
          isNonEmptyString(workflowVersionId) ||
          isNonEmptyString(coreWorkflowVersionId)
        ) {
          validationResult.errors.push({
            code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
            message: t`workflowVersionId must not be set for engine component key ${engineComponentKey}`,
            userFriendlyMessage: msg`Workflow version must not be set for this item type`,
          });
        }

        if (isNonEmptyString(frontComponentUniversalIdentifier)) {
          validationResult.errors.push({
            code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
            message: t`frontComponentId must not be set for engine component key ${engineComponentKey}`,
            userFriendlyMessage: msg`Front component must not be set for this item type`,
          });
        }

        break;
      }
      default: {
        if (
          isNonEmptyString(workflowVersionId) ||
          isNonEmptyString(coreWorkflowVersionId)
        ) {
          validationResult.errors.push({
            code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
            message: t`workflowVersionId must not be set for engine component key ${engineComponentKey}`,
            userFriendlyMessage: msg`Workflow version must not be set for this item type`,
          });
        }

        if (isNonEmptyString(frontComponentUniversalIdentifier)) {
          validationResult.errors.push({
            code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
            message: t`frontComponentId must not be set for engine component key ${engineComponentKey}`,
            userFriendlyMessage: msg`Front component must not be set for this item type`,
          });
        }

        break;
      }
    }
  }

  private validateNavigationPayload({
    payload,
    navigationTargetObjectMetadataUniversalIdentifier,
    validationResult,
  }: {
    payload: PathCommandMenuItemPayload | null;
    navigationTargetObjectMetadataUniversalIdentifier: string | null;
    validationResult: FailedFlatEntityValidation<
      'commandMenuItem',
      'create' | 'update'
    >;
  }): void {
    // Pre-2-38 upgrade commands replayed during sequential upgrades still
    // produce the { objectMetadataItemId } shape, dual-written with the
    // foreign key by the 2-35 backfill; the 2-38 slow migration erases it.
    if (isObjectMetadataCommandMenuItemPayload(payload)) {
      return;
    }

    if (!isDefined(payload)) {
      if (!isDefined(navigationTargetObjectMetadataUniversalIdentifier)) {
        validationResult.errors.push({
          code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
          message: t`either a path payload or navigationTargetObjectMetadataId is required when engineComponentKey is NAVIGATION`,
          userFriendlyMessage: msg`A path or a navigation target object is required for navigation items`,
        });
      }

      return;
    }

    if (isDefined(navigationTargetObjectMetadataUniversalIdentifier)) {
      validationResult.errors.push({
        code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
        message: t`payload and navigationTargetObjectMetadataId are mutually exclusive`,
        userFriendlyMessage: msg`A navigation item cannot carry both a path and a navigation target object`,
      });

      return;
    }

    if (!('path' in payload) || !isNonEmptyString(payload.path)) {
      validationResult.errors.push({
        code: CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
        message: t`payload must contain a non-empty "path" property`,
        userFriendlyMessage: msg`Payload must contain a path`,
      });
    }
  }
}
