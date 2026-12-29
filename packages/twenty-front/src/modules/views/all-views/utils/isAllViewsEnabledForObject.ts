import { StandardObjectNameSingular } from 'twenty-shared/types';

export const isAllViewsEnabledForObject = ({
  isAllViewsEnabled,
  objectNameSingular,
}: {
  isAllViewsEnabled: boolean;
  objectNameSingular: string | undefined;
}) =>
  isAllViewsEnabled &&
  objectNameSingular !== StandardObjectNameSingular.InboxThread;
