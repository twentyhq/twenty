import { useQuery } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';
import { useDebounce } from 'use-debounce';

import { EMPTY_EMAIL_BODY } from '@/activities/emails/editor/constants/EmptyEmailBody';
import { EmailHtmlPreview } from '@/activities/emails/editor/components/EmailHtmlPreview';
import { COMPILE_EMAIL_DOCUMENT_HTML } from '@/activities/emails/graphql/metadata-queries/compileEmailDocumentHtml';
import { type EmailPreviewDevice } from '@/activities/emails/types/EmailPreviewDevice';
import {
  type CompileEmailDocumentHtmlQuery,
  type CompileEmailDocumentHtmlQueryVariables,
} from '~/generated-metadata/graphql';

const PREVIEW_COMPILE_DEBOUNCE_MS = 400;

const StyledPreviewError = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  padding: ${themeCssVariables.spacing[4]};
  text-align: center;
`;

type EmailDocumentPreviewProps = {
  body: string;
  minHeight: number;
  device: EmailPreviewDevice;
};

export const EmailDocumentPreview = ({
  body,
  minHeight,
  device,
}: EmailDocumentPreviewProps) => {
  const { t } = useLingui();
  const [debouncedBody] = useDebounce(
    isNonEmptyString(body) ? body : EMPTY_EMAIL_BODY,
    PREVIEW_COMPILE_DEBOUNCE_MS,
  );

  const { data, previousData, error } = useQuery<
    CompileEmailDocumentHtmlQuery,
    CompileEmailDocumentHtmlQueryVariables
  >(COMPILE_EMAIL_DOCUMENT_HTML, {
    variables: { body: debouncedBody },
    fetchPolicy: 'no-cache',
  });

  if (isDefined(error)) {
    return (
      <StyledPreviewError>{t`This email can't be previewed.`}</StyledPreviewError>
    );
  }

  const html = (data ?? previousData)?.compileEmailDocumentHtml.html ?? '';

  return <EmailHtmlPreview html={html} minHeight={minHeight} device={device} />;
};
