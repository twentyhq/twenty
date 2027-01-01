import { SettingsApplicationContentIncludesTable } from '@/settings/applications/components/SettingsApplicationContentIncludesTable';
import { useLingui } from '@lingui/react/macro';
import { Section } from 'twenty-ui/components/layout';

import { type ApplicationContent } from '@/settings/applications/types/ApplicationContent';
import { ROLE_APPLICATION_CONTENT_TYPES } from '@/settings/roles/role-permissions/applications/constants/RoleApplicationContentTypes';

type SettingsRoleApplicationContentSectionProps = {
  applicationId: string;
  content: ApplicationContent;
};

export const SettingsRoleApplicationContentSection = ({
  applicationId,
  content,
}: SettingsRoleApplicationContentSectionProps) => {
  const { t } = useLingui();

  const contentTypes = ROLE_APPLICATION_CONTENT_TYPES.filter(
    (contentType) => content[contentType].length > 0,
  );

  if (contentTypes.length === 0) {
    return null;
  }

  return (
    <Section.Root>
      <Section.Header
        title={t`What it runs`}
        description={t`Turning access off stops this role from running these. Event and schedule triggers keep running.`}
      />
      <SettingsApplicationContentIncludesTable
        content={content}
        contentTypes={contentTypes}
        location={{ kind: 'installed', applicationId }}
      />
    </Section.Root>
  );
};
