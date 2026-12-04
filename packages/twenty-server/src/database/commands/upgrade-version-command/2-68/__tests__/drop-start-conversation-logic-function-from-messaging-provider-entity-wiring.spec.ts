import { DROP_START_CONVERSATION_LOGIC_FUNCTION_FROM_MESSAGING_PROVIDER_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-68/drop-start-conversation-logic-function-from-messaging-provider-upgrade-command-name.constant';
import { getWasRemovedInUpgradePropertyMetadata } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { MessagingProviderEntity } from 'src/engine/metadata-modules/messaging-provider/entities/messaging-provider.entity';

describe('messaging provider startConversationLogicFunctionUniversalIdentifier removal wiring', () => {
  it('marks the column as removed by the drop command', () => {
    expect(
      getWasRemovedInUpgradePropertyMetadata(MessagingProviderEntity)
        .startConversationLogicFunctionUniversalIdentifier?.upgradeCommandName,
    ).toBe(
      DROP_START_CONVERSATION_LOGIC_FUNCTION_FROM_MESSAGING_PROVIDER_UPGRADE_COMMAND_NAME,
    );
  });
});
