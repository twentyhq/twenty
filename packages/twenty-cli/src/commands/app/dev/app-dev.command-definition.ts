import { APP_PATH_OPTION } from '@/catalog/constants/app-path-option.constant';
import { APP_PRUNE_OPTIONS } from '@/catalog/constants/app-prune-options.constant';
import { type TargetCommandDefinition } from '@/catalog/types/command-definition.type';

export const APP_DEV_COMMAND_DEFINITION: TargetCommandDefinition = {
  path: ['app', 'dev'],
  description:
    'Watch app source, build complete snapshots and sync changes to the workspace',
  options: [
    APP_PATH_OPTION,
    ...APP_PRUNE_OPTIONS,
    {
      flags: '--create',
      description:
        'Allow registering and installing an app with no registration',
    },
    {
      flags: '--yes',
      description: 'Allow object and field deletions without asking',
    },
    {
      flags: '--verbose',
      description:
        'Show watched and excluded external paths when scope changes',
    },
  ],
  examples: [
    'twenty app dev --remote dev',
    'twenty app dev --create --no-prune',
    'twenty app dev --format ndjson --no-prune',
    'twenty app dev --verbose',
  ],
  outputModes: ['human', 'ndjson'],
  writes: true,
  needsProject: true,
  needsTarget: true,
  requiredPermissions: ['APPLICATIONS', 'UPLOAD_FILE'],
  load: async () =>
    (await import('@/commands/app/dev/run-app-dev-command')).runAppDevCommand,
};
