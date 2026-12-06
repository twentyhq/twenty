import { AppPath, navigate } from 'twenty-sdk/front-component';

export const openView = ({
  objectNamePlural,
  viewId,
}: {
  objectNamePlural: string;
  viewId: string;
}): Promise<void> =>
  navigate(AppPath.RecordIndexPage, { objectNamePlural }, { viewId });
