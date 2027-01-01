import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { TriggerEditor } from '@/triggers/components/TriggerEditor';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';
import { type TriggerTargetId } from '@/triggers/types/TriggerTargetId';

const StyledMessage = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  padding: ${themeCssVariables.spacing[4]};
`;

type TriggerSettingsLoaderProps = {
  targetId: TriggerTargetId;
  triggerId: string;
};

export const TriggerSettingsLoader = ({
  targetId,
  triggerId,
}: TriggerSettingsLoaderProps) => {
  const { t } = useLingui();
  const { triggers, isLoading } = useTriggersOfTarget(targetId);
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  const trigger = triggers.find(({ id }) => id === triggerId);

  if (!isDefined(trigger)) {
    return isLoading ? null : (
      <StyledMessage>{t`This trigger no longer exists.`}</StyledMessage>
    );
  }

  return (
    <TriggerEditor
      key={trigger.id}
      targetId={targetId}
      trigger={trigger}
      isReadOnly={!getIsMetadataItemCustom(trigger)}
    />
  );
};
