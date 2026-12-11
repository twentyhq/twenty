import { useQuery } from '@apollo/client/react';
import { isNonEmptyString } from '@sniptt/guards';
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

type EmailDocumentPreviewProps = {
  body: string;
  minHeight: number;
  device: EmailPreviewDevice;
};

// Renders a rich email as it is sent: the server compiles it, as when switching to HTML.
export const EmailDocumentPreview = ({
  body,
  minHeight,
  device,
}: EmailDocumentPreviewProps) => {
  const [debouncedBody] = useDebounce(
    isNonEmptyString(body) ? body : EMPTY_EMAIL_BODY,
    PREVIEW_COMPILE_DEBOUNCE_MS,
  );

  const { data, previousData } = useQuery<
    CompileEmailDocumentHtmlQuery,
    CompileEmailDocumentHtmlQueryVariables
  >(COMPILE_EMAIL_DOCUMENT_HTML, {
    variables: { body: debouncedBody },
    fetchPolicy: 'no-cache',
  });

  const html = (data ?? previousData)?.compileEmailDocumentHtml.html ?? '';

  return <EmailHtmlPreview html={html} minHeight={minHeight} device={device} />;
};
