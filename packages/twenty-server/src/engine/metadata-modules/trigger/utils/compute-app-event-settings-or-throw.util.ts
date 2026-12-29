import { isNonEmptyString } from '@sniptt/guards';
import { type TriggerAppEventSettings } from 'twenty-shared/application';
import { EXPRESSION_EVENT_VARIABLE_NAME } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type ConversationTriggerAppEvent } from 'src/engine/metadata-modules/trigger/types/conversation-trigger-app-event.type';
import { type FollowableAppEvent } from 'src/engine/metadata-modules/trigger/types/followable-app-event.type';
import { throwInvalidTriggerInput } from 'src/engine/metadata-modules/trigger/utils/throw-invalid-trigger-input.util';
import { compileValidationRuleTree } from 'src/engine/metadata-modules/validation-rule/utils/compile-validation-rule-tree.util';

export const computeAppEventSettingsOrThrow = ({
  appEvent: { eventUniversalIdentifier, connectedAccountId, condition },
  followableAppEvents,
}: {
  appEvent: ConversationTriggerAppEvent;
  followableAppEvents: FollowableAppEvent[];
}): TriggerAppEventSettings => {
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

  if (!isDefined(connectedAccounts) && isDefined(connectedAccountId)) {
    return throwInvalidTriggerInput(
      'This app event does not happen on a connected account',
    );
  }

  if (
    isDefined(connectedAccounts) &&
    !connectedAccounts.some(({ id }) => id === connectedAccountId)
  ) {
    return throwInvalidTriggerInput(
      'This app event needs the connectedAccountId of an account the member can use',
    );
  }

  const settings = {
    eventUniversalIdentifier,
    ...(isDefined(connectedAccountId) && { connectedAccountId }),
  };

  if (!isNonEmptyString(condition)) {
    return settings;
  }

  const compilation = compileValidationRuleTree({
    expression: condition,
    fields: [],
    variableRootNames: [EXPRESSION_EVENT_VARIABLE_NAME],
  });

  return compilation.isValid
    ? { ...settings, conditionTree: compilation.tree }
    : throwInvalidTriggerInput(
        `Condition "${condition}" is invalid: ${compilation.errorMessage}`,
      );
};
