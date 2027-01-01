import { useLingui } from '@lingui/react/macro';

import { SettingsApplicationContentTypeTable } from '@/settings/applications/components/SettingsApplicationContentTypeTable';
import { useApplicationContentItemDisplay } from '@/settings/applications/hooks/useApplicationContentItemDisplay';
import { useApplicationContentObjectResolver } from '@/settings/applications/hooks/useApplicationContentObjectResolver';
import { type ApplicationContent } from '@/settings/applications/types/ApplicationContent';
import { type ApplicationContentLocation } from '@/settings/applications/types/ApplicationContentLocation';
import { type ApplicationContentType } from '@/settings/applications/types/ApplicationContentType';
import { getApplicationContentIncludesText } from '@/settings/applications/utils/getApplicationContentIncludesText';

type SettingsApplicationContentIncludesTableProps = {
  content: ApplicationContent;
  contentTypes: ApplicationContentType[];
  location: ApplicationContentLocation;
};

export const SettingsApplicationContentIncludesTable = ({
  content,
  contentTypes,
  location,
}: SettingsApplicationContentIncludesTableProps) => {
  const { t } = useLingui();
  const resolveObject = useApplicationContentObjectResolver(content);
  const { getItemLabel } = useApplicationContentItemDisplay(content);

  return (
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
      location={location}
    />
  );
};
