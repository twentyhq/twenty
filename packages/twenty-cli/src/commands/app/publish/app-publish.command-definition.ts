import { APP_PATH_OPTION } from '@/catalog/constants/app-path-option.constant';
import { type LocalCommandDefinition } from '@/catalog/types/command-definition.type';

export const APP_PUBLISH_COMMAND_DEFINITION: LocalCommandDefinition = {
  path: ['app', 'publish'],
  description: 'Build and publish the app to npm or a private Twenty registry',
  options: [
    {
      flags: '--private',
      description:
        'Publish to a Twenty server registry using --remote or the active target',
    },
    APP_PATH_OPTION,
    {
      flags: '--tag <tag>',
      description: 'npm dist-tag, for example beta or next',
    },
  ],
  examples: [
    'twenty app publish',
    'twenty app publish --private --remote dev',
    'twenty app publish --path ./apps/billing --tag beta --json',
  ],
  outputModes: ['human', 'json'],
  writes: true,
  needsProject: true,
  needsTarget: false,
  load: async () =>
    (await import('@/commands/app/publish/run-app-publish-command'))
      .runAppPublishCommand,
};
