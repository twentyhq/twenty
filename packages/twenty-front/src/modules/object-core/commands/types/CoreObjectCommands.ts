import { type CoreObjectCommandConfig } from '@/object-core/commands/types/CoreObjectCommandConfig';
import { type SidePanelGroupContext } from '@/side-panel/types/SidePanelGroupContext';

export type CoreObjectCommands = {
  objectCommands: CoreObjectCommandConfig[];
  selectionCommands: CoreObjectCommandConfig[];
  objectSectionContext: SidePanelGroupContext | undefined;
  selectionSectionContext: SidePanelGroupContext | undefined;
};
