import { type ApplicationKind } from 'twenty-shared/application';

export type PermissionApplication = {
  id: string;
  universalIdentifier: string;
  name: string;
  kind: ApplicationKind;
};
