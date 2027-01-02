import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { isBoolean } from '@sniptt/guards';
import {
  MAX_TRIGGERS_PER_TARGET,
  TRIGGER_TYPES,
} from 'twenty-shared/application';
import { type ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WORKSPACE_OWNED_PROPERTIES_BY_METADATA_NAME } from 'src/engine/metadata-modules/flat-entity/constant/workspace-owned-properties-by-metadata-name.constant';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';
import {
  type FailedFlatEntityValidation,
  type FlatEntityValidationError,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { type FlatEntityCreationValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-creation-validation-args.type';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { findFlatTriggerTargetApplicationUniversalIdentifier } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/find-flat-trigger-target-application-universal-identifier.util';
import { validateFlatTriggerAppEventSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-app-event-settings.util';
import { validateFlatTriggerCallerApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-caller-application.util';
import { validateFlatTriggerCronSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-cron-settings.util';
import { validateFlatTriggerConversationTarget } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-conversation-target.util';
import { validateFlatTriggerOnceSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-once-settings.util';
import { validateFlatTriggerDatabaseEventSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-database-event-settings.util';
import { validateFlatTriggerRouteIsUnique } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-route-is-unique.util';
import { validateFlatTriggerRouteSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-route-settings.util';
import { validateFlatTriggerRouteTarget } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-route-target.util';
import { validateFlatTriggerTargetApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-target-application.util';
import { validateFlatTriggerTargetSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-target-settings.util';
import { validateFlatTriggerTargetsOnlyOneEntity } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-targets-only-one-entity.util';

type TriggerValidationMaps = UniversalFlatEntityValidationArgs<
  typeof ALL_METADATA_NAME.trigger
>['optimisticFlatEntityMapsAndRelatedFlatEntityMaps'];

type ValidatedFlatTrigger = Pick<
  UniversalFlatTrigger,
  | 'universalIdentifier'
  | 'applicationUniversalIdentifier'
  | 'type'
  | 'universalSettings'
  | 'isActive'
  | 'logicFunctionUniversalIdentifier'
  | 'agentUniversalIdentifier'
  | 'workflowUniversalIdentifier'
  | 'inboxThreadId'
  | 'targetSettings'
  | 'expiresAt'
  | 'isPrivate'
  | 'createdByUserWorkspaceId'
>;

const buildInvalidTriggerError = (
  message: string,
): FlatEntityValidationError<TriggerExceptionCode> => ({
  code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
  message,
  userFriendlyMessage: msg`A trigger is invalid`,
});

const TARGET_PROPERTIES = [
  'logicFunctionUniversalIdentifier',
  'agentUniversalIdentifier',
  'workflowUniversalIdentifier',
  'inboxThreadId',
] as const satisfies (keyof ValidatedFlatTrigger)[];

const haveSameTriggerTarget = (
  first: Pick<ValidatedFlatTrigger, (typeof TARGET_PROPERTIES)[number]>,
  second: Pick<ValidatedFlatTrigger, (typeof TARGET_PROPERTIES)[number]>,
): boolean =>
  TARGET_PROPERTIES.every(
    (targetProperty) => first[targetProperty] === second[targetProperty],
  );

const validateTriggerTypeAndTargetAreUnchanged = ({
  fromFlatTrigger,
  toFlatTrigger,
}: {
  fromFlatTrigger: ValidatedFlatTrigger;
  toFlatTrigger: ValidatedFlatTrigger;
}): FlatEntityValidationError[] =>
  fromFlatTrigger.type === toFlatTrigger.type &&
  haveSameTriggerTarget(fromFlatTrigger, toFlatTrigger)
    ? []
    : [
        buildInvalidTriggerError(
          t`The type and target of a trigger cannot change`,
        ),
      ];

const validateTriggerTarget = ({
  flatTrigger,
  maps,
}: {
  flatTrigger: ValidatedFlatTrigger;
  maps: TriggerValidationMaps;
}): FlatEntityValidationError[] => {
  const onlyOneEntityErrors = validateFlatTriggerTargetsOnlyOneEntity({
    flatTrigger,
  });

  if (onlyOneEntityErrors.length > 0) {
    return onlyOneEntityErrors;
  }

  if (isDefined(flatTrigger.inboxThreadId)) {
    return validateFlatTriggerConversationTarget({
      flatTrigger,
      flatTriggerMaps: maps.flatTriggerMaps,
    });
  }

  if (
    isFlatTriggerOfType(flatTrigger, 'ONCE') ||
    isDefined(flatTrigger.expiresAt) ||
    flatTrigger.isPrivate
  ) {
    return [
      buildInvalidTriggerError(
        t`Only a trigger that posts into a conversation can fire once, expire or be private`,
      ),
    ];
  }

  const targetApplicationUniversalIdentifier =
    findFlatTriggerTargetApplicationUniversalIdentifier({ flatTrigger, maps });

  if (!isDefined(targetApplicationUniversalIdentifier)) {
    return [
      {
        code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
        message: t`Trigger target not found`,
        userFriendlyMessage: msg`The logic function, agent or workflow of a trigger was not found`,
      },
    ];
  }

  const errors: FlatEntityValidationError[] = [
    ...validateFlatTriggerTargetApplication({
      triggerApplicationUniversalIdentifier:
        flatTrigger.applicationUniversalIdentifier,
      targetApplicationUniversalIdentifier,
    }),
    ...validateFlatTriggerTargetSettings({ flatTrigger }),
  ];

  const otherTriggerCount = Object.values(
    maps.flatTriggerMaps.byUniversalIdentifier,
  ).filter(
    (otherFlatTrigger) =>
      isDefined(otherFlatTrigger) &&
      otherFlatTrigger.universalIdentifier !==
        flatTrigger.universalIdentifier &&
      haveSameTriggerTarget(otherFlatTrigger, flatTrigger),
  ).length;

  if (otherTriggerCount >= MAX_TRIGGERS_PER_TARGET) {
    errors.push(
      buildInvalidTriggerError(
        t`A logic function, agent or workflow cannot have more than ${MAX_TRIGGERS_PER_TARGET} triggers`,
      ),
    );
  }

  return errors;
};

const validateTriggerSettings = ({
  flatTrigger,
  maps: {
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    flatEventMetadataMaps,
  },
  identityAssertionHeaderName,
}: {
  flatTrigger: ValidatedFlatTrigger;
  maps: TriggerValidationMaps;
  identityAssertionHeaderName: string | undefined;
}): FlatEntityValidationError[] => {
  if (!isPlainObject(flatTrigger.universalSettings)) {
    return [buildInvalidTriggerError(t`Trigger settings must be an object`)];
  }

  if (isFlatTriggerOfType(flatTrigger, 'CRON')) {
    return validateFlatTriggerCronSettings({
      universalSettings: flatTrigger.universalSettings,
    });
  }

  if (isFlatTriggerOfType(flatTrigger, 'DATABASE_EVENT')) {
    return validateFlatTriggerDatabaseEventSettings({
      universalSettings: flatTrigger.universalSettings,
      shouldListenToOneObjectAndAction:
        isDefined(flatTrigger.agentUniversalIdentifier) ||
        isDefined(flatTrigger.inboxThreadId),
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });
  }

  if (isFlatTriggerOfType(flatTrigger, 'APP_EVENT')) {
    return validateFlatTriggerAppEventSettings({
      universalSettings: flatTrigger.universalSettings,
      triggerApplicationUniversalIdentifier:
        flatTrigger.applicationUniversalIdentifier,
      canListenToOtherApplications:
        isDefined(flatTrigger.workflowUniversalIdentifier) ||
        isDefined(flatTrigger.inboxThreadId),
      flatEventMetadataMaps,
    });
  }

  if (isFlatTriggerOfType(flatTrigger, 'ONCE')) {
    return validateFlatTriggerOnceSettings({
      universalSettings: flatTrigger.universalSettings,
    });
  }

  if (isFlatTriggerOfType(flatTrigger, 'ROUTE')) {
    return [
      ...validateFlatTriggerRouteTarget({ flatTrigger }),
      ...validateFlatTriggerRouteSettings({
        universalSettings: flatTrigger.universalSettings,
        identityAssertionHeaderName,
      }),
    ];
  }

  const supportedTypes = TRIGGER_TYPES.join(', ');

  return [
    buildInvalidTriggerError(t`Trigger type must be one of: ${supportedTypes}`),
  ];
};

const validateTriggerIsActive = ({
  isActive,
}: Pick<ValidatedFlatTrigger, 'isActive'>): FlatEntityValidationError[] =>
  isBoolean(isActive)
    ? []
    : [buildInvalidTriggerError(t`Trigger isActive must be true or false`)];

@Injectable()
export class FlatTriggerValidatorService {
  constructor(private readonly twentyConfigService: TwentyConfigService) {}

  public validateCreation({
    finalFlatEntityMaps,
    flatEntityToValidate: flatTrigger,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: maps,
    buildOptions,
  }: FlatEntityCreationValidationArgs<
    typeof ALL_METADATA_NAME.trigger
  >): FailedFlatEntityValidation<'trigger', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatTrigger.universalIdentifier,
      },
      metadataName: 'trigger',
      type: 'create',
    });

    if (
      isDefined(
        findFlatEntityByUniversalIdentifier({
          flatEntityMaps: maps.flatTriggerMaps,
          universalIdentifier: flatTrigger.universalIdentifier,
        }),
      )
    ) {
      validationResult.errors.push({
        code: TriggerExceptionCode.TRIGGER_ALREADY_EXISTS,
        message: t`Trigger with this universal identifier already exists`,
        userFriendlyMessage: msg`Trigger already exists`,
      });
    }

    validationResult.errors.push(
      ...validateFlatTriggerCallerApplication({
        callerApplicationUniversalIdentifier:
          buildOptions.applicationUniversalIdentifier,
        triggerApplicationUniversalIdentifier:
          flatTrigger.applicationUniversalIdentifier,
      }),
      ...validateTriggerIsActive(flatTrigger),
      ...validateTriggerTarget({ flatTrigger, maps }),
      ...validateTriggerSettings({
        flatTrigger,
        maps,
        identityAssertionHeaderName: this.twentyConfigService.get(
          'SERVER_ADMIN_IDENTITY_ASSERTION_HEADER',
        ),
      }),
      ...validateFlatTriggerRouteIsUnique({
        flatTrigger,
        flatTriggerMaps: maps.flatTriggerMaps,
        finalFlatTriggerMaps: finalFlatEntityMaps,
      }),
    );

    return validationResult;
  }

  public validateDeletion({
    flatEntityToValidate: { universalIdentifier },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: { flatTriggerMaps },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.trigger
  >): FailedFlatEntityValidation<'trigger', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: { universalIdentifier },
      metadataName: 'trigger',
      type: 'delete',
    });

    if (
      !isDefined(
        findFlatEntityByUniversalIdentifier({
          flatEntityMaps: flatTriggerMaps,
          universalIdentifier,
        }),
      )
    ) {
      validationResult.errors.push({
        code: TriggerExceptionCode.TRIGGER_NOT_FOUND,
        message: t`Trigger not found`,
        userFriendlyMessage: msg`Trigger not found`,
      });
    }

    return validationResult;
  }

  public validateUpdate({
    universalIdentifier,
    flatEntityUpdate,
    finalFlatEntityMaps,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: maps,
    buildOptions,
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.trigger
  >): FailedFlatEntityValidation<'trigger', 'update'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: { universalIdentifier },
      metadataName: 'trigger',
      type: 'update',
    });

    const fromFlatTrigger = findFlatEntityByUniversalIdentifier({
      flatEntityMaps: maps.flatTriggerMaps,
      universalIdentifier,
    });

    if (!isDefined(fromFlatTrigger)) {
      validationResult.errors.push({
        code: TriggerExceptionCode.TRIGGER_NOT_FOUND,
        message: t`Trigger not found`,
        userFriendlyMessage: msg`Trigger not found`,
      });

      return validationResult;
    }

    const toFlatTrigger = { ...fromFlatTrigger, ...flatEntityUpdate };

    validationResult.errors.push(...validateTriggerIsActive(toFlatTrigger));

    const workspaceOwnedProperties: string[] =
      WORKSPACE_OWNED_PROPERTIES_BY_METADATA_NAME.trigger ?? [];

    const isWorkspaceOwnedUpdateOnly = Object.keys(flatEntityUpdate).every(
      (property) => workspaceOwnedProperties.includes(property),
    );

    if (isWorkspaceOwnedUpdateOnly) {
      return validationResult;
    }

    validationResult.errors.push(
      ...validateFlatTriggerCallerApplication({
        callerApplicationUniversalIdentifier:
          buildOptions.applicationUniversalIdentifier,
        triggerApplicationUniversalIdentifier:
          fromFlatTrigger.applicationUniversalIdentifier,
      }),
      ...validateTriggerTypeAndTargetAreUnchanged({
        fromFlatTrigger,
        toFlatTrigger,
      }),
      ...validateTriggerTarget({ flatTrigger: toFlatTrigger, maps }),
      ...validateTriggerSettings({
        flatTrigger: toFlatTrigger,
        maps,
        identityAssertionHeaderName: this.twentyConfigService.get(
          'SERVER_ADMIN_IDENTITY_ASSERTION_HEADER',
        ),
      }),
      ...validateFlatTriggerRouteIsUnique({
        flatTrigger: toFlatTrigger,
        flatTriggerMaps: maps.flatTriggerMaps,
        finalFlatTriggerMaps: finalFlatEntityMaps,
      }),
    );

    return validationResult;
  }

  public getSourceUniversalIdentifiers({
    logicFunctionUniversalIdentifier,
    agentUniversalIdentifier,
    workflowUniversalIdentifier,
  }: Pick<
    UniversalFlatTrigger,
    | 'logicFunctionUniversalIdentifier'
    | 'agentUniversalIdentifier'
    | 'workflowUniversalIdentifier'
  >): string[] {
    return [
      logicFunctionUniversalIdentifier,
      agentUniversalIdentifier,
      workflowUniversalIdentifier,
    ].filter(isDefined);
  }
}
