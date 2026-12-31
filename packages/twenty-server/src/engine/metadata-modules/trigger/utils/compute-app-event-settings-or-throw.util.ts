import { type TriggerAppEventSettings } from 'twenty-shared/application';
import { EXPRESSION_EVENT_VARIABLE_NAME } from 'twenty-shared/constants';
import { isDefined, printStoredExpressionTree } from 'twenty-shared/utils';

import { type FollowableAppEvent } from 'src/engine/metadata-modules/trigger/types/followable-app-event.type';
import { computeTriggerConditionTreeOrThrow } from 'src/engine/metadata-modules/trigger/utils/compute-trigger-condition-tree-or-throw.util';
import { throwInvalidTriggerInput } from 'src/engine/metadata-modules/trigger/utils/throw-invalid-trigger-input.util';
import { compileValidationRuleTree } from 'src/engine/metadata-modules/validation-rule/utils/compile-validation-rule-tree.util';

type AppEventInput = {
  eventUniversalIdentifier: string;
  connectedAccountId?: string | null;
  condition?: string | null;
};

const assertAppEventIsFollowableOrThrow = ({
  appEvent: { eventUniversalIdentifier, connectedAccountId },
  followableAppEvents,
  isConnectedAccountRequired,
}: {
  appEvent: AppEventInput;
  followableAppEvents: FollowableAppEvent[];
  isConnectedAccountRequired: boolean;
}): void => {
  const followableAppEvent = followableAppEvents.find(
    ({ flatEventMetadata }) =>
      flatEventMetadata.universalIdentifier === eventUniversalIdentifier,
  );

  if (!isDefined(followableAppEvent)) {
    return throwInvalidTriggerInput(
      `App event "${eventUniversalIdentifier}" was not found`,
    );
  }

  const { connectedAccounts } = followableAppEvent;

  if (!isDefined(connectedAccountId)) {
    return isDefined(connectedAccounts) && isConnectedAccountRequired
      ? throwInvalidTriggerInput(
          'This app event needs the connectedAccountId of an account the member can use',
        )
      : undefined;
  }

  if (!isDefined(connectedAccounts)) {
    return throwInvalidTriggerInput(
      'This app event does not happen on a connected account',
    );
  }

  if (!connectedAccounts.some(({ id }) => id === connectedAccountId)) {
    return throwInvalidTriggerInput(
      'This app event needs the connectedAccountId of an account the member can use',
    );
  }
};

export const computeAppEventSettingsOrThrow = ({
  appEvent,
  storedSettings,
  followableAppEvents,
  isConnectedAccountRequired,
}: {
  appEvent: AppEventInput;
  storedSettings?: TriggerAppEventSettings;
  followableAppEvents: FollowableAppEvent[];
  isConnectedAccountRequired: boolean;
}): TriggerAppEventSettings => {
  const { eventUniversalIdentifier, connectedAccountId, condition } = appEvent;

  // Someone who cannot use the account may still edit the rest of the trigger
  const isListeningToStoredEvent =
    isDefined(storedSettings) &&
    storedSettings.eventUniversalIdentifier === eventUniversalIdentifier &&
    (storedSettings.connectedAccountId ?? null) ===
      (connectedAccountId ?? null);

  if (!isListeningToStoredEvent) {
    assertAppEventIsFollowableOrThrow({
      appEvent,
      followableAppEvents,
      isConnectedAccountRequired,
    });
  }

  const conditionTree = computeTriggerConditionTreeOrThrow({
    condition,
    storedCondition: printStoredExpressionTree({
      tree: storedSettings?.conditionTree,
      fields: [],
    }),
    storedConditionTree: storedSettings?.conditionTree,
    compile: (expression) =>
      compileValidationRuleTree({
        expression,
        fields: [],
        variableRootNames: [EXPRESSION_EVENT_VARIABLE_NAME],
      }),
  });

  return {
    eventUniversalIdentifier,
    ...(isDefined(connectedAccountId) && { connectedAccountId }),
    ...(isDefined(conditionTree) && { conditionTree }),
  };
};
