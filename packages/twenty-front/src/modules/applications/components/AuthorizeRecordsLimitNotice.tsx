import { useQuery } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { IconInfoCircle } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { getOAuthClientRecordOperations } from '@/applications/utils/getOAuthClientRecordOperations';
import { getObjectOperationsSummary } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperationsSummary';
import { FindOAuthClientRecordsLimitsDocument } from '~/generated-metadata/graphql';

const StyledContainer = styled.div`
  margin-top: ${themeCssVariables.spacing[6]};
`;

type AuthorizeRecordsLimitNoticeProps = {
  applicationRegistrationId: string;
};

export const AuthorizeRecordsLimitNotice = ({
  applicationRegistrationId,
}: AuthorizeRecordsLimitNoticeProps) => {
  const { t } = useLingui();
  const { data } = useQuery(FindOAuthClientRecordsLimitsDocument);

  const recordsLimit = data?.currentWorkspace.installedApplications.find(
    (application) =>
      application.applicationRegistrationId === applicationRegistrationId,
  )?.oAuthClientRecordsLimit;

  if (!isDefined(recordsLimit)) {
    return null;
  }

  const { label } = getObjectOperationsSummary({
    operations: getOAuthClientRecordOperations(recordsLimit),
    isAdvanced: false,
  });
  const allowedActions = label.toLocaleLowerCase();

  return (
    <StyledContainer>
      <InlineBanner status="info" icon={<IconInfoCircle aria-hidden="true" />}>
        {t`Limited by an admin. Allowed on records: ${allowedActions}. Some settings are blocked too.`}
      </InlineBanner>
    </StyledContainer>
  );
};
