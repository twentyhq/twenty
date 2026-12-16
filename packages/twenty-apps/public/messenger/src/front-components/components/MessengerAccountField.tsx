import { t } from 'twenty-sdk/front-component';
import { getPublicAssetUrl } from 'twenty-sdk/utils';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Field, Input, InputGroup } from 'twenty-ui/primitives/input';

import { MessengerHistoryImportStatus } from 'src/front-components/components/MessengerHistoryImportStatus';
import { formatMessengerHandle } from 'src/utils/format-messenger-handle.util';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

type MessengerAccountFieldProps = {
  name: string;
  handle: string;
  historyImport: MessengerHistoryImportState | null;
  importProgress: number | undefined;
};

export const MessengerAccountField = ({
  name,
  handle,
  historyImport,
  importProgress,
}: MessengerAccountFieldProps) => {
  const username = formatMessengerHandle(handle);

  return (
    <Field.Root>
      <Field.Label>{t('Account')}</Field.Label>
      <InputGroup
        startElement={
          <Avatar
            src={getPublicAssetUrl('messenger-logomark.svg')}
            name="Messenger"
            size="sm"
            shape="rounded-square"
          />
        }
        endElement={
          <MessengerHistoryImportStatus
            historyImport={historyImport}
            progress={importProgress}
          />
        }
      >
        <Input
          readOnly
          value={
            name === handle || name === username
              ? username
              : `${name} · ${username}`
          }
        />
      </InputGroup>
    </Field.Root>
  );
};
