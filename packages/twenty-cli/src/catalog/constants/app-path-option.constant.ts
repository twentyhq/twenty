import { type CommandOptionDefinition } from '@/catalog/types/command-option-definition.type';

export const APP_PATH_OPTION: CommandOptionDefinition = {
  flags: '--path <directory>',
  description: 'App directory (default: the app containing the current folder)',
};
