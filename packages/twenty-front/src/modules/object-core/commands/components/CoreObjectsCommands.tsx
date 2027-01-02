import { CoreAgentEditionCommand } from '@/object-core/commands/components/CoreAgentEditionCommand';
import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { CoreObjectConfirmationCommand } from '@/object-core/commands/components/CoreObjectConfirmationCommand';
import { type CoreObjectCommandConfig } from '@/object-core/commands/types/CoreObjectCommandConfig';

type CoreObjectsCommandsProps = {
  commands: CoreObjectCommandConfig[];
};

export const CoreObjectsCommands = ({ commands }: CoreObjectsCommandsProps) =>
  commands.map((command) => {
    const { id, label, Icon } = command;

    switch (command.type) {
      case 'action':
        return (
          <CoreObjectCommand
            key={id}
            id={id}
            label={label}
            Icon={Icon}
            onClick={command.onClick}
          />
        );
      case 'confirmation':
        return (
          <CoreObjectConfirmationCommand
            key={id}
            id={id}
            label={label}
            Icon={Icon}
            confirmation={command.confirmation}
          />
        );
      case 'agentEdition':
        return (
          <CoreAgentEditionCommand
            key={id}
            id={id}
            label={label}
            Icon={Icon}
            agent={command.agent}
            edition={command.edition}
          />
        );
    }
  });
