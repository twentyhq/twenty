import { getCoreAgentBreadcrumbLinks } from '@/object-core/agents/utils/getCoreAgentBreadcrumbLinks';
import { getCoreAgentLink } from '@/object-core/agents/utils/getCoreAgentLink';
import { SETTINGS_ACCESS_TAB_ID } from 'twenty-shared/application';
import { useEditableApplicationGrant } from '@/settings/roles/hooks/useEditableApplicationGrant';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { type BreadcrumbProps } from '@/ui/navigation/bread-crumb/types/BreadcrumbProps';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useSearchParams } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { FindOneAgentDocument } from '~/generated-metadata/graphql';

export const useSettingsRoleSubPageLinks = ({
  roleId,
  links,
}: {
  roleId: string;
  links: BreadcrumbProps['links'];
}) => {
  const { t } = useLingui();
  const [searchParams] = useSearchParams();
  const fromAgentId = searchParams.get('fromAgent');

  const editableApplicationGrant = useEditableApplicationGrant(roleId);

  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );

  const { data: agentData } = useQuery(FindOneAgentDocument, {
    variables: { id: fromAgentId ?? '' },
    skip: !isNonEmptyString(fromAgentId),
  });

  const agent = isNonEmptyString(fromAgentId)
    ? agentData?.findOneAgent
    : undefined;

  if (isDefined(agent)) {
    return {
      finishPath: getCoreAgentLink(agent.id),
      breadcrumbLinks: getCoreAgentBreadcrumbLinks([
        { children: agent.label, href: getCoreAgentLink(agent.id) },
        ...links,
      ]),
    };
  }

  if (isDefined(editableApplicationGrant)) {
    const accessTabPath = getSettingsPath(
      SettingsPath.ApplicationDetail,
      { applicationId: editableApplicationGrant.applicationId },
      undefined,
      SETTINGS_ACCESS_TAB_ID,
    );

    return {
      finishPath: accessTabPath,
      breadcrumbLinks: [
        { children: t`Apps`, href: getSettingsPath(SettingsPath.Applications) },
        {
          children: editableApplicationGrant.constraints.applicationName,
          href: accessTabPath,
        },
        ...links,
      ],
    };
  }

  return {
    finishPath: getSettingsPath(SettingsPath.RoleDetail, { roleId }),
    breadcrumbLinks: [
      { children: t`Roles`, href: getSettingsPath(SettingsPath.Roles) },
      {
        children: settingsDraftRole.label,
        href: getSettingsPath(SettingsPath.RoleDetail, { roleId }),
      },
      ...links,
    ],
  };
};
