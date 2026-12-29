import { useQuery } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { IconInfoCircle } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { getObjectOperationsSummary } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperationsSummary';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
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

  const { objects, ...allObjectsLimit } = recordsLimit;
  const { label } = getObjectOperationsSummary({
    operations: getObjectOperations({
      role: { recordsPermissions: allObjectsLimit },
    }),
    isAdvanced: false,
  });
  const allowedActions = label.toLocaleLowerCase();

  return (
    <StyledContainer>
      <InlineBanner status="info" icon={<IconInfoCircle aria-hidden="true" />}>
        {isNonEmptyArray(objects)
          ? t`Limited by an admin, depending on the object. Some settings blocked.`
          : t`Limited by an admin. Records: ${allowedActions}. Some settings blocked.`}
      </InlineBanner>
    </StyledContainer>
  );
};
