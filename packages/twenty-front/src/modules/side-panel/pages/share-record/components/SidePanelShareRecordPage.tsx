import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { useObjectMetadataItemById } from '@/object-metadata/hooks/useObjectMetadataItemById';
import { getLinkToShowPage } from '@/object-metadata/utils/getLinkToShowPage';
import { RecordSharingPermissionsEffect } from '@/object-record/record-sharing/components/RecordSharingPermissionsEffect';
import { RecordSharingRefreshEffect } from '@/object-record/record-sharing/components/RecordSharingRefreshEffect';
import { RECORD_SHARE_ACCESS_LEVELS } from '@/object-record/record-sharing/constants/RecordShareAccessLevels';
import { useRecordSharing } from '@/object-record/record-sharing/hooks/useRecordSharing';
import { getRecordShareRoleAccessNote } from '@/object-record/record-sharing/utils/getRecordShareRoleAccessNote';
import { getRecordSharingReadOnlyDescription } from '@/object-record/record-sharing/utils/getRecordSharingReadOnlyDescription';
import { SidePanelShareRecordContent } from '@/side-panel/pages/share-record/components/SidePanelShareRecordContent';
import { shareRecordTargetComponentState } from '@/side-panel/pages/share-record/states/shareRecordTargetComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { type RecordTargetInput } from '~/generated-metadata/graphql';

const SidePanelShareRecordPageContent = ({
  target,
}: {
  target: RecordTargetInput;
}) => {
  const { t } = useLingui();
  const { objectMetadataItem } = useObjectMetadataItemById({
    objectId: target.objectMetadataId,
  });
  const sharingState = useRecordSharing({ recordTarget: target });
  const { labelPlural } = objectMetadataItem;
  const readOnlyDescription = isDefined(sharingState.sharing)
    ? getRecordSharingReadOnlyDescription({
        sharing: sharingState.sharing,
        objectLabelPlural: labelPlural,
      })
    : undefined;

  return (
    <>
      <RecordSharingPermissionsEffect
        recordTarget={target}
        permissions={sharingState.sharing?.permissions}
      />
      <RecordSharingRefreshEffect refetch={sharingState.refetch} />
      <SidePanelShareRecordContent
        objectLabelPlural={labelPlural}
        description={t`People you add get this record even if their role can't access ${labelPlural}. Field permissions still apply.`}
        readOnlyDescription={
          isDefined(readOnlyDescription) ? t(readOnlyDescription) : undefined
        }
        accessLevels={RECORD_SHARE_ACCESS_LEVELS}
        recordUrl={
          new URL(
            getLinkToShowPage(objectMetadataItem.nameSingular, {
              id: target.recordId,
            }),
            window.location.origin,
          ).href
        }
        sharingState={sharingState}
        getShareNote={(share) =>
          getRecordShareRoleAccessNote({
            share,
            roles: sharingState.sharing?.roles ?? [],
            objectLabelPlural: labelPlural,
          })
        }
      />
    </>
  );
};

export const SidePanelShareRecordPage = () => {
  const shareRecordTarget = useAtomComponentStateValue(
    shareRecordTargetComponentState,
  );

  if (!isDefined(shareRecordTarget)) {
    return null;
  }

  return <SidePanelShareRecordPageContent target={shareRecordTarget} />;
};
