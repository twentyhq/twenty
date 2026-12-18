import { registerEnumType } from '@nestjs/graphql';

export enum AppKeyValueScope {
  WORKSPACE = 'WORKSPACE',
  WORKSPACE_PROTECTED = 'WORKSPACE_PROTECTED',
  SERVER = 'SERVER',
}

registerEnumType(AppKeyValueScope, {
  name: 'AppKeyValueScope',
  description:
    'WORKSPACE entries are private to one workspace install of the application. WORKSPACE_PROTECTED entries are private to one workspace install too, but only an application token that is not bound to a user can write or delete them: a logic function can, a front component can only read them. SERVER entries are shared across every install: the value is always the claiming workspaceId and only that workspace can overwrite or delete the key.',
});
