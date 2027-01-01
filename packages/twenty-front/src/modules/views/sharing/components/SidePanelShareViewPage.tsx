import { useLingui } from '@lingui/react/macro';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { VIEW_SHARE_ACCESS_LEVELS } from '@/metadata-sharing/constants/ViewShareAccessLevels';
import { useMetadataSharing } from '@/metadata-sharing/hooks/useMetadataSharing';
import { useObjectMetadataItemById } from '@/object-metadata/hooks/useObjectMetadataItemById';
import { SidePanelShareRecordContent } from '@/side-panel/pages/share-record/components/SidePanelShareRecordContent';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useSetViewPrivate } from '@/views/sharing/hooks/useSetViewPrivate';
import { sharedItemIdComponentState } from '@/side-panel/pages/share-record/states/sharedItemIdComponentState';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { type View } from '@/views/types/View';
import { ShareableMetadataName } from '~/generated-metadata/graphql';

type SidePanelShareViewPageContentProps = {
  view: Pick<
    View,
    'id' | 'isPrivate' | 'objectMetadataId' | 'callerPermissions'
  >;
};

const SidePanelShareViewPageContent = ({
  view: { id, isPrivate, objectMetadataId, callerPermissions },
}: SidePanelShareViewPageContentProps) => {
  const { t } = useLingui();
  const { objectMetadataItem } = useObjectMetadataItemById({
    objectId: objectMetadataId,
  });
  const { setPrivate, isSaving } = useSetViewPrivate(id);
  const metadataSharing = useMetadataSharing({
    metadata: { metadataName: ShareableMetadataName.VIEW, metadataId: id },
    isPrivate,
    canManageSharing: callerPermissions?.canShare ?? false,
  });

  return (
    <SidePanelShareRecordContent
      recordUrl={
        new URL(
          getAppPath(
            AppPath.RecordIndexPage,
            { objectNamePlural: objectMetadataItem.namePlural },
            { viewId: id },
          ),
          window.location.origin,
        ).href
      }
      objectLabelPlural={t`Views`}
      description={t`People you add see this view, with only the records their role gives them.`}
      readOnlyDescription={t`Only the person who created this view can change who has access.`}
      accessLevels={VIEW_SHARE_ACCESS_LEVELS}
      sharingState={{
        ...metadataSharing,
        saving: metadataSharing.saving || isSaving,
        setPrivate,
      }}
    />
  );
};

export const SidePanelShareViewPage = () => {
  const sharedItemId = useAtomComponentStateValue(sharedItemIdComponentState);
  const view = useAtomFamilySelectorValue(viewFromViewIdFamilySelector, {
    viewId: sharedItemId ?? '',
  });

  return isDefined(view) ? (
    <SidePanelShareViewPageContent key={view.id} view={view} />
  ) : null;
};
