import { SettingsApplicationContentIncludesTable } from '@/settings/applications/components/SettingsApplicationContentIncludesTable';
import { useLingui } from '@lingui/react/macro';
import { Link } from 'react-router-dom';
import { Section } from 'twenty-ui/components/layout';
import { Button } from 'twenty-ui/primitives/input';

import { type ApplicationContent } from '@/settings/applications/types/ApplicationContent';
import { type ApplicationContentLocation } from '@/settings/applications/types/ApplicationContentLocation';
import { getApplicationContentPath } from '@/settings/applications/utils/getApplicationContentPath';
import { getNonEmptyApplicationContentTypes } from '@/settings/applications/utils/getNonEmptyApplicationContentTypes';
import { TableFooter } from '@/ui/layout/table/components/TableFooter';

const SUMMARY_CONTENT_TYPE_LIMIT = 6;

type SettingsApplicationContentSummarySectionProps = {
  applicationName: string;
  content: ApplicationContent;
  location: ApplicationContentLocation;
};

export const SettingsApplicationContentSummarySection = ({
  applicationName,
  content,
  location,
}: SettingsApplicationContentSummarySectionProps) => {
  const { t } = useLingui();

  const contentTypes = getNonEmptyApplicationContentTypes(content);

  if (contentTypes.length === 0) {
    return null;
  }

  return (
    <Section.Root>
      <Section.Header
        title={t`Content`}
        description={t`What ${applicationName} adds to your workspace`}
      />
      <SettingsApplicationContentIncludesTable
        content={content}
        contentTypes={contentTypes.slice(0, SUMMARY_CONTENT_TYPE_LIMIT)}
        location={location}
      />
      <TableFooter>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          role="link"
          render={<Link to={getApplicationContentPath({ location })} />}
        >
          {t`See more`}
        </Button>
      </TableFooter>
    </Section.Root>
  );
};
