import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type BuiltInAccountApp } from '@/settings/app-preferences/types/BuiltInAccountApp';
import { getBuiltInAccountAppObjectNames } from '@/settings/app-preferences/utils/getBuiltInAccountAppObjectNames';
import { SettingsApplicationContentTypeTable } from '@/settings/applications/components/SettingsApplicationContentTypeTable';
import { useLingui } from '@lingui/react/macro';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';

type SettingsBuiltInAccountAppContentSectionProps = {
  builtInAccountApp: BuiltInAccountApp;
  applicationName: string;
};

export const SettingsBuiltInAccountAppContentSection = ({
  builtInAccountApp,
  applicationName,
}: SettingsBuiltInAccountAppContentSectionProps) => {
  const { t } = useLingui();
  const { objectMetadataItems } = useObjectMetadataItems();

  const objectLabels = getBuiltInAccountAppObjectNames(builtInAccountApp)
    .map(
      (objectNameSingular) =>
        objectMetadataItems.find(
          (objectMetadataItem) =>
            objectMetadataItem.nameSingular === objectNameSingular,
        )?.labelPlural,
    )
    .filter(isDefined);

  if (!isNonEmptyArray(objectLabels)) {
    return null;
  }

  return (
    <Section.Root>
      <Section.Header
        title={t`Content`}
        description={t`What ${applicationName} adds to your workspace`}
      />
      <SettingsApplicationContentTypeTable
        rows={[
          {
            contentType: 'objects',
            secondaryText: objectLabels.join(', '),
            count: objectLabels.length,
          },
        ]}
        secondaryColumnLabel={t`Includes`}
      />
    </Section.Root>
  );
};
