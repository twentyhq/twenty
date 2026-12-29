import { isNonEmptyString } from '@sniptt/guards';
import {
  type TriggerAppEventSettings,
  type TriggerDatabaseEventSettings,
  type TriggerSettings,
} from 'twenty-shared/application';
import { EXPRESSION_EVENT_VARIABLE_NAME } from 'twenty-shared/constants';
import { type StoredExpressionTree } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type z } from 'zod';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { TRIGGER_SETTINGS_INPUT_SCHEMA_BY_TYPE } from 'src/engine/metadata-modules/trigger/schemas/trigger-settings-input.schema';
import { type AuthorableTriggerType } from 'src/engine/metadata-modules/trigger/types/authorable-trigger-type.type';
import { printTriggerCondition } from 'src/engine/metadata-modules/trigger/utils/print-trigger-condition.util';
import { throwInvalidTriggerInput } from 'src/engine/metadata-modules/trigger/utils/throw-invalid-trigger-input.util';
import { buildValidationRuleFieldDescriptors } from 'src/engine/metadata-modules/validation-rule/utils/build-validation-rule-field-descriptors.util';
import { compileValidationRuleTree } from 'src/engine/metadata-modules/validation-rule/utils/compile-validation-rule-tree.util';
import { DATABASE_EVENT_TRIGGER_CONDITION_COMPILE_OPTIONS } from 'src/engine/workspace-event-emitter/constants/database-event-trigger-condition-compile-options.constant';

type ConditionMaps = Pick<
  AllFlatEntityMaps,
  'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
>;

const parseSettingsOrThrow = <TSchema extends z.ZodType>(
  schema: TSchema,
  settings: unknown,
): z.infer<TSchema> => {
  const parsing = schema.safeParse(settings);

  if (!parsing.success) {
    const issues = parsing.error.issues
      .map(
        ({ path, message }) => `${['settings', ...path].join('.')}: ${message}`,
      )
      .join('; ');

    return throwInvalidTriggerInput(`Invalid trigger settings: ${issues}`);
  }

  return parsing.data;
};

const computeConditionTreeOrThrow = ({
  condition,
  storedSettings,
  compile,
  ...maps
}: ConditionMaps & {
  condition: string | null | undefined;
  storedSettings: TriggerSettings | undefined;
  compile: (expression: string) => ReturnType<typeof compileValidationRuleTree>;
}): StoredExpressionTree | undefined => {
  if (!isNonEmptyString(condition)) {
    return undefined;
  }

  // A stored condition whose field was later deleted must not block unrelated edits
  if (
    isDefined(storedSettings) &&
    'conditionTree' in storedSettings &&
    printTriggerCondition({ settings: storedSettings, ...maps }) === condition
  ) {
    return storedSettings.conditionTree;
  }

  const compilation = compile(condition);

  return compilation.isValid
    ? compilation.tree
    : throwInvalidTriggerInput(
        `Condition "${condition}" is invalid: ${compilation.errorMessage}`,
      );
};

const computeDatabaseEventSettingsOrThrow = ({
  settings: {
    objectMetadataId,
    action,
    watchedFieldMetadataIds,
    batchMode,
    condition,
  },
  storedSettings,
  ...maps
}: ConditionMaps & {
  settings: z.infer<
    (typeof TRIGGER_SETTINGS_INPUT_SCHEMA_BY_TYPE)['DATABASE_EVENT']
  >;
  storedSettings: TriggerSettings | undefined;
}): TriggerDatabaseEventSettings => {
  const conditionTree = computeConditionTreeOrThrow({
    condition,
    storedSettings:
      isDefined(storedSettings) &&
      'objectMetadataId' in storedSettings &&
      storedSettings.objectMetadataId === objectMetadataId
        ? storedSettings
        : undefined,
    compile: (expression) =>
      isDefined(objectMetadataId)
        ? compileValidationRuleTree({
            expression,
            fields: buildValidationRuleFieldDescriptors({
              objectMetadataId,
              ...maps,
            }),
            ...DATABASE_EVENT_TRIGGER_CONDITION_COMPILE_OPTIONS,
          })
        : {
            isValid: false,
            errorMessage: 'a condition needs a trigger on one known object',
          },
    ...maps,
  });

  return {
    ...(isDefined(objectMetadataId) && { objectMetadataId }),
    ...(isDefined(action) && { action }),
    ...(isDefined(watchedFieldMetadataIds) &&
      watchedFieldMetadataIds.length > 0 && { watchedFieldMetadataIds }),
    ...(isDefined(batchMode) && { batchMode }),
    ...(isDefined(conditionTree) && { conditionTree }),
  };
};

const computeAppEventSettingsOrThrow = ({
  settings: { eventUniversalIdentifier, connectedAccountId, condition },
  storedSettings,
  ...maps
}: ConditionMaps & {
  settings: z.infer<
    (typeof TRIGGER_SETTINGS_INPUT_SCHEMA_BY_TYPE)['APP_EVENT']
  >;
  storedSettings: TriggerSettings | undefined;
}): TriggerAppEventSettings => {
  const conditionTree = computeConditionTreeOrThrow({
    condition,
    storedSettings,
    compile: (expression) =>
      compileValidationRuleTree({
        expression,
        fields: [],
        variableRootNames: [EXPRESSION_EVENT_VARIABLE_NAME],
      }),
    ...maps,
  });

  return {
    eventUniversalIdentifier,
    ...(isDefined(connectedAccountId) && { connectedAccountId }),
    ...(isDefined(conditionTree) && { conditionTree }),
  };
};

export const computeTriggerSettingsOrThrow = ({
  type,
  settings,
  storedSettings,
  ...maps
}: ConditionMaps & {
  type: AuthorableTriggerType;
  settings: unknown;
  storedSettings?: TriggerSettings;
}): TriggerSettings => {
  switch (type) {
    case 'CRON': {
      const { pattern, spreadMs } = parseSettingsOrThrow(
        TRIGGER_SETTINGS_INPUT_SCHEMA_BY_TYPE.CRON,
        settings,
      );

      return { pattern, ...(isDefined(spreadMs) && { spreadMs }) };
    }
    case 'DATABASE_EVENT':
      return computeDatabaseEventSettingsOrThrow({
        settings: parseSettingsOrThrow(
          TRIGGER_SETTINGS_INPUT_SCHEMA_BY_TYPE.DATABASE_EVENT,
          settings,
        ),
        storedSettings,
        ...maps,
      });
    case 'APP_EVENT':
      return computeAppEventSettingsOrThrow({
        settings: parseSettingsOrThrow(
          TRIGGER_SETTINGS_INPUT_SCHEMA_BY_TYPE.APP_EVENT,
          settings,
        ),
        storedSettings,
        ...maps,
      });
    case 'ROUTE': {
      const { forwardedRequestHeaders, ...routeSettings } =
        parseSettingsOrThrow(
          TRIGGER_SETTINGS_INPUT_SCHEMA_BY_TYPE.ROUTE,
          settings,
        );

      return {
        ...routeSettings,
        ...(isDefined(forwardedRequestHeaders) && { forwardedRequestHeaders }),
      };
    }
  }
};
