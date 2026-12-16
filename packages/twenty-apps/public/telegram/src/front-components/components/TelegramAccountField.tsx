import { t } from 'twenty-sdk/front-component';
import { getPublicAssetUrl } from 'twenty-sdk/utils';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Field, Input, InputGroup } from 'twenty-ui/primitives/input';

import { TelegramHistoryImportStatus } from 'src/front-components/components/TelegramHistoryImportStatus';
import { formatTelegramHandle } from 'src/front-components/utils/format-telegram-handle.util';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

type TelegramAccountFieldProps = {
  name: string;
  handle: string;
  historyImport: TelegramHistoryImportState | null;
  importProgress: number | undefined;
};

export const TelegramAccountField = ({
  name,
  handle,
  historyImport,
  importProgress,
}: TelegramAccountFieldProps) => {
  const formattedHandle = formatTelegramHandle(handle);

  return (
    <Field.Root>
      <Field.Label>{t('Account')}</Field.Label>
      <InputGroup
        startElement={
          <Avatar
            src={getPublicAssetUrl('telegram.svg')}
            name="Telegram"
            size="sm"
            shape="rounded-square"
          />
        }
        endElement={
          <TelegramHistoryImportStatus
            historyImport={historyImport}
            progress={importProgress}
          />
        }
      >
        <Input
          readOnly
          value={
            name === handle ? formattedHandle : `${name} · ${formattedHandle}`
          }
        />
      </InputGroup>
    </Field.Root>
  );
};
