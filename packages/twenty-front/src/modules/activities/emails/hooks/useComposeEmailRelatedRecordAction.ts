import { useComposeEmailForTargetRecord } from '@/activities/emails/hooks/useComposeEmailForTargetRecord';
import { type ActivityTargetableObject } from '@/activities/types/ActivityTargetableEntity';
import { type RelatedRecordActionBinding } from '@/activities/types/RelatedRecordAction';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { IconMail } from 'twenty-ui/icon';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

type UseComposeEmailRelatedRecordActionParams = {
  targetRecord: ActivityTargetableObject;
};

export const useComposeEmailRelatedRecordAction = ({
  targetRecord,
}: UseComposeEmailRelatedRecordActionParams): RelatedRecordActionBinding => {
  const { t } = useLingui();
  const { openComposer, loading } =
    useComposeEmailForTargetRecord(targetRecord);
  const canComposeEmail = useHasPermissionFlag(
    PermissionFlagType.SEND_EMAIL_TOOL,
  );

  return {
    action: {
      id: 'compose-email',
      label: t`Compose email`,
      Icon: IconMail,
      isVisible: canComposeEmail,
      disabled: loading,
      execute: openComposer,
    },
  };
};
