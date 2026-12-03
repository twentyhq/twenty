import styled from '@emotion/styled';
import { useId } from 'react';
import { t } from 'twenty-sdk/front-component';
import { getPublicAssetUrl } from 'twenty-sdk/utils';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Field, InputGroup } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { WhatsappHistoryImportStatus } from 'src/front-components/components/WhatsappHistoryImportStatus';
import { type WhatsappHistoryImportState } from 'src/types/whatsapp-history-import-state.type';

const StyledAccountName = styled.span`
  color: ${() => themeCssVariables.font.color.primary};
  flex: 1;
  font-size: ${() => themeCssVariables.font.size.md};
  margin-left: ${() => themeCssVariables.spacing[1]};
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledHandle = styled.span`
  color: ${() => themeCssVariables.font.color.tertiary};
  margin-left: ${() => themeCssVariables.spacing[1]};
`;

type WhatsappAccountFieldProps = {
  name: string;
  handle: string;
  historyImport: WhatsappHistoryImportState | null;
  importProgress: number | undefined;
};

export const WhatsappAccountField = ({
  name,
  handle,
  historyImport,
  importProgress,
}: WhatsappAccountFieldProps) => {
  const labelId = useId();

  return (
    <Field.Root>
      <Field.Label id={labelId}>{t('Account')}</Field.Label>
      <InputGroup
        aria-labelledby={labelId}
        hasFocusRing={false}
        startElement={
          <Avatar
            src={getPublicAssetUrl('whatsapp-logomark.svg')}
            name="WhatsApp"
            size="md"
            shape="square"
            variant="outline"
          />
        }
        endElement={
          <WhatsappHistoryImportStatus
            historyImport={historyImport}
            progress={importProgress}
          />
        }
      >
        <StyledAccountName>
          {name === handle ? (
            handle
          ) : (
            <>
              {name}
              <StyledHandle>{handle}</StyledHandle>
            </>
          )}
        </StyledAccountName>
      </InputGroup>
    </Field.Root>
  );
};
