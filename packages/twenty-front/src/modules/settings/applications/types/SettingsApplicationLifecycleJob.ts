import { type ApplicationLifecycleOperation } from '~/generated-metadata/graphql';

export type SettingsApplicationLifecycleJob = {
  universalIdentifier: string;
  operation: ApplicationLifecycleOperation;
  progress?: number;
};
