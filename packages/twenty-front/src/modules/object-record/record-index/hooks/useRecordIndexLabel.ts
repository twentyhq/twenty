import { useLingui } from '@lingui/react/macro';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useRecordIndexLabel = ({
  nameSingular,
  labelPlural,
}: Pick<EnrichedObjectMetadataItem, 'nameSingular' | 'labelPlural'>) => {
  const { t } = useLingui();
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  const isInboxThread = nameSingular === StandardObjectNameSingular.InboxThread;

  return isInboxEnabled && isInboxThread ? t`Inbox` : labelPlural;
};
