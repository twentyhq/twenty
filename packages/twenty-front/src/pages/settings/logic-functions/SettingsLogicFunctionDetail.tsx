import { useLingui } from '@lingui/react/macro';
import { useParams } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';

import { SETTINGS_AI_PAGE } from '@/settings/ai/constants/SettingsAiPage';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsSkeletonLoader } from '@/settings/components/SettingsSkeletonLoader';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { SettingsLogicFunctionDetailTabContent } from '@/settings/logic-functions/components/SettingsLogicFunctionDetailTabContent';
import { SettingsLogicFunctionLabelContainer } from '@/settings/logic-functions/components/SettingsLogicFunctionLabelContainer';
import { useLogicFunctionDetail } from '@/settings/logic-functions/hooks/useLogicFunctionDetail';

const LOGIC_FUNCTION_DETAIL_ID = 'logic-function-detail';

export const SettingsLogicFunctionDetail = () => {
  const { t } = useLingui();
  const { logicFunctionId = '', applicationId } = useParams();

  const instanceId = `${LOGIC_FUNCTION_DETAIL_ID}-${logicFunctionId}`;

  const logicFunctionDetail = useLogicFunctionDetail({
    logicFunctionId,
    applicationId,
    tabListComponentInstanceId: instanceId,
  });
  const {
    applicationName,
    formValues,
    logicFunction,
    onChange,
    loading,
    isReadonly,
    tabs,
  } = logicFunctionDetail;

  const breadcrumbLinks = isDefined(applicationId)
    ? (() => {
        const applicationContentHref = getSettingsPath(
          SettingsPath.ApplicationDetail,
          { applicationId },
          undefined,
          'content',
        );
        return [
          {
            children: t`Workspace`,
            href: getSettingsPath(SettingsPath.General),
          },
          {
            children: t`Applications`,
            href: getSettingsPath(SettingsPath.Applications),
          },
          { children: applicationName ?? '', href: applicationContentHref },
          { children: t`Logic functions`, href: applicationContentHref },
          { children: logicFunction?.name ?? '' },
        ];
      })()
    : [
        {
          children: t`Workspace`,
          href: getSettingsPath(SettingsPath.General),
        },
        {
          children: t(SETTINGS_AI_PAGE.label),
          href: getSettingsPath(SettingsPath.AI),
        },
        { children: t`Logic functions` },
        { children: logicFunction?.name ?? '' },
      ];

  if (loading) {
    return <SettingsSkeletonLoader />;
  }

  return (
    <SettingsPageLayout
      pageTitle={formValues.name}
      title={
        <SettingsLogicFunctionLabelContainer
          value={formValues.name}
          onChange={onChange('name')}
          readonly={isReadonly}
        />
      }
      links={breadcrumbLinks}
      secondaryBar={
        <SettingsTabBar
          aria-label={t`Function details`}
          tabs={tabs}
          componentInstanceId={instanceId}
        />
      }
    >
      <SettingsPageContainer>
        <SettingsLogicFunctionDetailTabContent
          logicFunctionId={logicFunctionId}
          logicFunctionDetail={logicFunctionDetail}
        />
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
