import { useLingui } from '@lingui/react/macro';
import { Section } from 'twenty-ui/components/layout';

import { SettingsApplicationContentTypeTable } from '@/settings/applications/components/SettingsApplicationContentTypeTable';
import { useApplicationContentItemDisplay } from '@/settings/applications/hooks/useApplicationContentItemDisplay';
import { useApplicationContentObjectResolver } from '@/settings/applications/hooks/useApplicationContentObjectResolver';
import { type ApplicationContent } from '@/settings/applications/types/ApplicationContent';
import { getApplicationContentIncludesText } from '@/settings/applications/utils/getApplicationContentIncludesText';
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
  const resolveObject = useApplicationContentObjectResolver(content);
  const { getItemLabel } = useApplicationContentItemDisplay(content);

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
      <SettingsApplicationContentTypeTable
        rows={contentTypes.map((contentType) => ({
          contentType,
          count: content[contentType].length,
          secondaryText: getApplicationContentIncludesText({
            contentType,
            items: content[contentType],
            getItemLabel: (item) => getItemLabel({ contentType, item }),
            getObjectLabel: (objectUniversalIdentifier) =>
              resolveObject(objectUniversalIdentifier)?.label,
            unknownObjectLabel: t`Unknown object`,
            formatFieldCountOnObject: ({ count, objectLabel }) =>
              t`${count} on ${objectLabel}`,
          }),
        }))}
        secondaryColumnLabel={t`Includes`}
        location={{ kind: 'installed', applicationId }}
      />
    </Section.Root>
  );
};
