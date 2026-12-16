import { t } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { Status } from 'twenty-ui/primitives/data-display';

import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

type MessengerHistoryImportStatusProps = {
  historyImport: MessengerHistoryImportState | null;
  progress: number | undefined;
};

export const MessengerHistoryImportStatus = ({
  historyImport,
  progress,
}: MessengerHistoryImportStatusProps) => {
  if (historyImport?.status === 'FAILED') {
    return (
      <Status color="red" weight="medium">
        {t('Import failed')}
      </Status>
    );
  }

  if (historyImport?.status === 'PARTIALLY_FAILED') {
    return (
      <Status color="orange" weight="medium">
        {t('Partially imported')}
      </Status>
    );
  }

  if (historyImport?.status !== 'IMPORTING') {
    return null;
  }

  return (
    <Status color="turquoise" weight="medium" loading aria-live="polite">
      {isDefined(progress)
        ? t('Importing {progress}%', { progress })
        : t('Importing')}
    </Status>
  );
};
