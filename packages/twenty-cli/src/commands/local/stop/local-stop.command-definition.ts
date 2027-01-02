import { LOCAL_TEST_OPTION } from '@/catalog/constants/local-test-option.constant';
import { type LocalCommandDefinition } from '@/catalog/types/command-definition.type';

export const LOCAL_STOP_COMMAND_DEFINITION: LocalCommandDefinition = {
  path: ['local', 'stop'],
  description: 'Stop the local environment, preserving its data',
  options: [LOCAL_TEST_OPTION],
  examples: ['twenty local stop'],
  outputModes: ['human', 'json'],
  writes: true,
  needsProject: false,
  needsTarget: false,
  load: async () =>
    (await import('@/commands/local/stop/run-local-stop-command'))
      .runLocalStopCommand,
};
