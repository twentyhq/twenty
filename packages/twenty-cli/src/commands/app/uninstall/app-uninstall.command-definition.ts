import { APP_PATH_OPTION } from '@/catalog/constants/app-path-option.constant';
import { type TargetCommandDefinition } from '@/catalog/types/command-definition.type';

export const APP_UNINSTALL_COMMAND_DEFINITION: TargetCommandDefinition = {
  path: ['app', 'uninstall'],
  description:
    'Uninstall the app from the workspace, deleting its objects, fields and their data',
  options: [
    APP_PATH_OPTION,
    {
      flags: '--universal-identifier <id>',
      description:
        'Uninstall the app with this universal identifier, works without a local project',
    },
    {
      flags: '--yes',
      description: 'Uninstall without asking',
    },
  ],
  examples: [
    'twenty app uninstall --remote dev',
    'twenty app uninstall --yes --json',
    'twenty app uninstall --universal-identifier <id> --yes',
  ],
  outputModes: ['human', 'json'],
  writes: true,
  needsProject: true,
  needsTarget: true,
  requiredPermissions: ['APPLICATIONS'],
  load: async () =>
    (await import('@/commands/app/uninstall/run-app-uninstall-command'))
      .runAppUninstallCommand,
};
