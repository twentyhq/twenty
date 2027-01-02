import { type IconComponent } from 'twenty-ui/icon';

import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { type CoreObjectCommandConfirmation } from '@/object-core/commands/types/CoreObjectCommandConfirmation';

export type CoreObjectCommandConfig = {
  id: string;
  label: string;
  Icon: IconComponent;
  isAvailable: boolean;
} & (
  | { type: 'action'; onClick: () => void }
  | { type: 'confirmation'; confirmation: CoreObjectCommandConfirmation }
  | {
      type: 'agentEdition';
      agent: CoreAgent;
      edition: 'save' | 'discard';
    }
);
