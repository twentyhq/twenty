import { useLingui } from '@lingui/react/macro';

import { getInboxThreadIndexLabel } from '@/inbox/utils/getInboxThreadIndexLabel';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useRecordIndexLabel = (
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelPlural'
  >,
) => {
  const { t } = useLingui();
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  return getInboxThreadIndexLabel({
    objectMetadataItem,
    isInboxEnabled,
    translate: (message) => t(message),
  });
};
