import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { METADATA_SHARE_ACCESS_LEVELS } from '@/metadata-sharing/constants/MetadataShareAccessLevels';
import { useMetadataSharing } from '@/metadata-sharing/hooks/useMetadataSharing';
import { useSetCoreWorkflowPrivate } from '@/object-core/workflows/hooks/useSetCoreWorkflowPrivate';
import { getCoreWorkflowLink } from '@/object-core/workflows/utils/getCoreWorkflowLink';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { SidePanelShareRecordContent } from '@/side-panel/pages/share-record/components/SidePanelShareRecordContent';
import { useSidePanelWorkflowIdOrThrow } from '@/side-panel/pages/workflow/hooks/useSidePanelWorkflowIdOrThrow';
import {
  GetCoreWorkflowDocument,
  type GetCoreWorkflowQuery,
} from '~/generated/graphql';
import { ShareableMetadataName } from '~/generated-metadata/graphql';

type SidePanelShareWorkflowPageContentProps = {
  coreWorkflow: Pick<
    NonNullable<GetCoreWorkflowQuery['coreWorkflow']>,
    'id' | 'isPrivate' | 'canChangeVisibility'
  >;
};

const SidePanelShareWorkflowPageContent = ({
  coreWorkflow: { id, isPrivate, canChangeVisibility },
}: SidePanelShareWorkflowPageContentProps) => {
  const { t } = useLingui();
  const { setPrivate, saving } = useSetCoreWorkflowPrivate(id);
  const metadataSharing = useMetadataSharing({
    metadata: { metadataName: ShareableMetadataName.WORKFLOW, metadataId: id },
    isPrivate,
    canManageSharing: canChangeVisibility,
  });

  return (
    <SidePanelShareRecordContent
      recordUrl={
        new URL(getCoreWorkflowLink({ id }), window.location.origin).href
      }
      objectLabelPlural={t`Workflows`}
      description={t`People you add get this workflow even if their role can't access Workflows.`}
      readOnlyDescription={t`Only the person who created this workflow can change who has access.`}
      accessLevels={METADATA_SHARE_ACCESS_LEVELS}
      sharingState={{
        ...metadataSharing,
        saving: metadataSharing.saving || saving,
        setPrivate,
      }}
    />
  );
};

export const SidePanelShareWorkflowPage = () => {
  const coreWorkflowId = useSidePanelWorkflowIdOrThrow();
  const { data } = useQuery(GetCoreWorkflowDocument, {
    client: useApolloCoreClient(),
    variables: { coreWorkflowId },
  });

  return isDefined(data?.coreWorkflow) ? (
    <SidePanelShareWorkflowPageContent
      key={data.coreWorkflow.id}
      coreWorkflow={data.coreWorkflow}
    />
  ) : null;
};
