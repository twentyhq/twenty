import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { isPathCommandMenuItemPayload } from '@/command-menu-item/engine-command/utils/isPathCommandMenuItemPayload';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useNavigateOutsideSplitView } from '@/pane-page/hooks/useNavigateOutsideSplitView';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

export const NavigationEngineCommand = () => {
  const { payload, navigationTargetObjectMetadataId } =
    useHeadlessCommandContextApi();
  const navigateOutsideSplitView = useNavigateOutsideSplitView();
  const { objectMetadataItems } = useObjectMetadataItems();

  const onExecute = () => {
    if (isDefined(navigationTargetObjectMetadataId)) {
      const objectMetadataItem = objectMetadataItems.find(
        (item) => item.id === navigationTargetObjectMetadataId,
      );

      if (!isDefined(objectMetadataItem)) {
        return;
      }

      navigateOutsideSplitView(
        getAppPath(AppPath.RecordIndexPage, {
          objectNamePlural: objectMetadataItem.namePlural,
        }),
      );

      return;
    }

    if (isDefined(payload) && isPathCommandMenuItemPayload(payload)) {
      navigateOutsideSplitView(payload.path);
    }
  };

  return <HeadlessEngineCommandWrapperEffect execute={onExecute} />;
};
