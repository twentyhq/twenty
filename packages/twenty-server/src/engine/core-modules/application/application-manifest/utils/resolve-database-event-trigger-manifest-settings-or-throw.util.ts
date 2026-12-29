import { msg } from '@lingui/core/macro';
import { isString } from '@sniptt/guards';
import {
  type RecordEventTriggerManifestSettings,
  type DatabaseEventTriggerSettings,
  isRecordEventTriggerManifestSettings,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';
import { type ExpressionNode } from 'twenty-shared/expression';
import { isDefined } from 'twenty-shared/utils';

import { computeDatabaseEventWatchedFieldName } from 'src/engine/core-modules/application/application-manifest/utils/compute-database-event-watched-field-name.util';
import { type DatabaseEventTriggerManifestLookup } from 'src/engine/core-modules/application/application-manifest/types/database-event-trigger-manifest-lookup.type';
import { findDatabaseEventTriggerManifestField } from 'src/engine/core-modules/application/application-manifest/utils/find-database-event-trigger-manifest-field.util';
import { findDatabaseEventTriggerManifestObjectNameSingular } from 'src/engine/core-modules/application/application-manifest/utils/find-database-event-trigger-manifest-object-name-singular.util';
import { findDatabaseEventTriggerManifestObjectUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/find-database-event-trigger-manifest-object-universal-identifier.util';
import { listDatabaseEventTriggerManifestConditionFields } from 'src/engine/core-modules/application/application-manifest/utils/list-database-event-trigger-manifest-condition-fields.util';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { deriveUniversalTriggerDatabaseEventSettings } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-trigger-database-event-settings.util';
import { isTriggerDatabaseEventSettingsResolved } from 'src/engine/metadata-modules/flat-trigger/utils/is-trigger-database-event-settings-resolved.util';
import { compileValidationRuleTree } from 'src/engine/metadata-modules/validation-rule/utils/compile-validation-rule-tree.util';
import { DATABASE_EVENT_TRIGGER_CONDITION_COMPILE_OPTIONS } from 'src/engine/workspace-event-emitter/constants/database-event-trigger-condition-compile-options.constant';

const WILDCARD = '*';

const throwInvalidTrigger = ({
  subject,
  reason,
}: {
  subject: string;
  reason: string;
}): never => {
  throw new ApplicationException(
    `${subject}: ${reason}`,
    ApplicationExceptionCode.INVALID_INPUT,
    {
      userFriendlyMessage: msg`A database event trigger in this application is invalid.`,
    },
  );
};

const compileConditionTreeOrThrow = ({
  condition,
  objectUniversalIdentifier,
  lookup,
  subject,
}: {
  condition: string;
  objectUniversalIdentifier: string | undefined;
  lookup: DatabaseEventTriggerManifestLookup;
  subject: string;
}): ExpressionNode => {
  if (!isDefined(objectUniversalIdentifier)) {
    return throwInvalidTrigger({
      subject,
      reason: 'a condition needs a trigger on one object',
    });
  }

  const compilation = compileValidationRuleTree({
    expression: condition,
    fields: listDatabaseEventTriggerManifestConditionFields({
      lookup,
      objectUniversalIdentifier,
    }),
    ...DATABASE_EVENT_TRIGGER_CONDITION_COMPILE_OPTIONS,
  });

  return compilation.isValid
    ? compilation.tree
    : throwInvalidTrigger({
        subject,
        reason: `condition "${condition}" is invalid: ${compilation.errorMessage}`,
      });
};

// Settings come from JavaScript apps too, where a condition may not be text
const readConditionOrThrow = ({
  condition,
  subject,
}: {
  condition: unknown;
  subject: string;
}): string | undefined => {
  if (!isDefined(condition) || condition === '') {
    return undefined;
  }

  return isString(condition)
    ? condition
    : throwInvalidTrigger({ subject, reason: 'the condition must be text' });
};

const resolveLegacySettingsOrThrow = ({
  settings: { eventName, updatedFields, batchMode },
  condition,
  lookup,
  subject,
}: {
  settings: DatabaseEventTriggerSettings;
  condition: string | undefined;
  lookup: DatabaseEventTriggerManifestLookup;
  subject: string;
}): UniversalTriggerSettings<'DATABASE_EVENT'> | undefined => {
  const [objectNameSingular] = eventName.split('.');
  const objectUniversalIdentifier =
    objectNameSingular === WILDCARD
      ? undefined
      : findDatabaseEventTriggerManifestObjectUniversalIdentifier({
          lookup,
          objectNameSingular,
        });

  if (
    objectNameSingular !== WILDCARD &&
    !isDefined(objectUniversalIdentifier)
  ) {
    return undefined;
  }

  const universalSettings = deriveUniversalTriggerDatabaseEventSettings({
    settings: {
      eventName,
      updatedFields,
      batchMode,
      ...(isDefined(condition) && {
        conditionTree: compileConditionTreeOrThrow({
          condition,
          objectUniversalIdentifier,
          lookup,
          subject,
        }),
      }),
    },
    lookup,
  });

  if (!isDefined(universalSettings)) {
    return throwInvalidTrigger({
      subject,
      reason: `event "${eventName}" cannot be listened to`,
    });
  }

  return isTriggerDatabaseEventSettingsResolved(universalSettings)
    ? universalSettings
    : undefined;
};

// Undefined for a legacy event name naming an object or a field this workspace does not have
export const resolveDatabaseEventTriggerManifestSettingsOrThrow = ({
  settings,
  lookup,
  subject,
}: {
  settings: RecordEventTriggerManifestSettings | DatabaseEventTriggerSettings;
  lookup: DatabaseEventTriggerManifestLookup;
  subject: string;
}): UniversalTriggerSettings<'DATABASE_EVENT'> | undefined => {
  const condition = readConditionOrThrow({
    condition: settings.condition,
    subject,
  });

  if (!isRecordEventTriggerManifestSettings(settings)) {
    return resolveLegacySettingsOrThrow({
      settings,
      condition,
      lookup,
      subject,
    });
  }

  const {
    objectUniversalIdentifier,
    action,
    watchedFieldUniversalIdentifiers = [],
    batchMode,
  } = settings;

  if (
    isDefined(objectUniversalIdentifier) &&
    !isDefined(
      findDatabaseEventTriggerManifestObjectNameSingular({
        lookup,
        objectUniversalIdentifier,
      }),
    )
  ) {
    return throwInvalidTrigger({
      subject,
      reason: `unknown object ${objectUniversalIdentifier}`,
    });
  }

  for (const fieldUniversalIdentifier of watchedFieldUniversalIdentifiers) {
    const field = findDatabaseEventTriggerManifestField({
      lookup,
      fieldUniversalIdentifier,
    });

    if (
      !isDefined(field) ||
      field.objectUniversalIdentifier !== objectUniversalIdentifier
    ) {
      return throwInvalidTrigger({
        subject,
        reason: `field ${fieldUniversalIdentifier} is not on the trigger's object`,
      });
    }

    if (!isDefined(computeDatabaseEventWatchedFieldName(field))) {
      return throwInvalidTrigger({
        subject,
        reason: `${field.name} cannot be watched: only a relation to a single record, or one target of a morph relation, changes on update`,
      });
    }
  }

  return {
    ...(isDefined(objectUniversalIdentifier) && {
      objectMetadataUniversalIdentifier: objectUniversalIdentifier,
    }),
    ...(action !== WILDCARD && { action }),
    ...(watchedFieldUniversalIdentifiers.length > 0 && {
      watchedFieldMetadataUniversalIdentifiers:
        watchedFieldUniversalIdentifiers,
    }),
    ...(isDefined(batchMode) && { batchMode }),
    ...(isDefined(condition) && {
      conditionTree: compileConditionTreeOrThrow({
        condition,
        objectUniversalIdentifier,
        lookup,
        subject,
      }),
    }),
  };
};
