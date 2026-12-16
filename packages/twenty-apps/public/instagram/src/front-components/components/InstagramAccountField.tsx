import { t } from 'twenty-sdk/front-component';
import { getPublicAssetUrl } from 'twenty-sdk/utils';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Field, Input, InputGroup } from 'twenty-ui/primitives/input';

import { InstagramHistoryImportStatus } from 'src/front-components/components/InstagramHistoryImportStatus';
import { formatInstagramHandle } from 'src/utils/format-instagram-handle.util';
import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';

type InstagramAccountFieldProps = {
  name: string;
  handle: string;
  historyImport: InstagramHistoryImportState | null;
  importProgress: number | undefined;
};

export const InstagramAccountField = ({
  name,
  handle,
  historyImport,
  importProgress,
}: InstagramAccountFieldProps) => {
  const username = formatInstagramHandle(handle);

  return (
    <Field.Root>
      <Field.Label>{t('Account')}</Field.Label>
      <InputGroup
        startElement={
          <Avatar
            src={getPublicAssetUrl('instagram-logomark.svg')}
            name="Instagram"
            size="sm"
            shape="rounded-square"
          />
        }
        endElement={
          <InstagramHistoryImportStatus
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
