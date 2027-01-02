import { type CommandOptionDefinition } from '@/catalog/types/command-option-definition.type';

export const LOCAL_TEST_OPTION: CommandOptionDefinition = {
  flags: '--test',
  description: 'Use the separate local test instance',
};
