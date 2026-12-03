import styled from '@emotion/styled';
import { isNonEmptyString } from '@sniptt/guards';
import { useId } from 'react';
import { t } from 'twenty-sdk/front-component';
import { getPublicAssetUrl } from 'twenty-sdk/utils';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Field, InputGroup } from 'twenty-ui/primitives/input';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { WHATSAPP_CONNECTION_PROVIDER_LOGO } from 'src/constants/whatsapp-connection-provider-logo.constant';
import { WhatsappHistoryImportStatus } from 'src/front-components/components/WhatsappHistoryImportStatus';
import { type WhatsappHistoryImportState } from 'src/types/whatsapp-history-import-state.type';

const StyledAccountName = styled.div`
  color: ${() => themeCssVariables.font.color.primary};
  flex: 1;
  font-size: ${() => themeCssVariables.font.size.md};
  margin-left: ${() => themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledHandle = styled.span`
  color: ${() => themeCssVariables.font.color.tertiary};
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
  const hasDistinctName = isNonEmptyString(name) && name !== handle;

  return (
    <Field.Root>
      <Field.Label id={labelId}>{t('Account')}</Field.Label>
      <InputGroup
        role="group"
        aria-labelledby={labelId}
        hasFocusRing={false}
        startElement={
          <Avatar
            src={getPublicAssetUrl(WHATSAPP_CONNECTION_PROVIDER_LOGO)}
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
          <OverflowingTextWithTooltip
            text={
              <>
                {hasDistinctName ? name : handle}
                {hasDistinctName && <StyledHandle> {handle}</StyledHandle>}
              </>
            }
            tooltipContent={hasDistinctName ? `${name} ${handle}` : handle}
          />
        </StyledAccountName>
      </InputGroup>
    </Field.Root>
  );
};
