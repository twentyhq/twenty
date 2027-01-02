import { type CommandOptionDefinition } from '@/catalog/types/command-option-definition.type';

export const APP_PRUNE_OPTIONS: CommandOptionDefinition[] = [
  {
    flags: '--prune',
    description:
      'Delete remote entities missing from the app source (the default, except for the workspace custom application)',
  },
  {
    flags: '--no-prune',
    description: 'Keep remote entities missing from the app source',
  },
  {
    flags: '--no-delete',
    description: 'Deprecated alias of --no-prune',
    hidden: true,
  },
];
