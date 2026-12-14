import { isNonEmptyString } from '@sniptt/guards';
import { useEffect, useState } from 'react';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { RestApiClient } from 'twenty-client-sdk/rest';
import { defineFrontComponent } from 'twenty-sdk/define';
import { useSelectedRecordIds, useTranslate } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { Callout } from 'twenty-ui/components/feedback';
import { Button } from 'twenty-ui/primitives/input';
import { Text } from 'twenty-ui/primitives/typography';
import { useTheme } from 'twenty-ui/theme';

import { DOCUMENT_VIEWER_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { Markdown } from 'src/utils/markdown-to-react';

type DocumentPreviewProps = { recordId: string };

type Preview = { content: string; pdfUrl?: string };

const DocumentPreview = ({ recordId }: DocumentPreviewProps) => {
  const { t } = useTranslate();
  const theme = useTheme();
  const [preview, setPreview] = useState<
    Preview | 'loading' | 'missing' | 'failed'
  >('loading');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const { documents } = await new CoreApiClient().query({
          documents: {
            __args: { filter: { id: { eq: recordId } }, first: 1 },
            edges: { node: { content: true, file: { url: true } } },
          },
        });

        if (cancelled) {
          return;
        }

        const document = documents?.edges?.[0]?.node;

        setPreview(
          isDefined(document)
            ? {
                content: document.content ?? '',
                pdfUrl: document.file?.[0]?.url ?? undefined,
              }
            : 'missing',
        );
      } catch {
        if (!cancelled) {
          setPreview('failed');
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [recordId]);

  if (preview === 'loading') {
    return <Text role="status">{t('Loading document…')}</Text>;
  }

  if (preview === 'failed') {
    return (
      <Callout
        role="alert"
        status="error"
        title={t(
          'Could not load the document. Reopen the preview to try again.',
        )}
      />
    );
  }

  if (preview === 'missing') {
    return (
      <Callout status="warning" title={t('This document is unavailable.')} />
    );
  }

  const webUrl = new RestApiClient().resolveUrl('/s/documents/view', {
    query: { id: recordId },
  });

  return (
    <div
      style={{
        height: '100%',
        overflow: 'auto',
        boxSizing: 'border-box',
        background: theme.background.secondary,
        padding: theme.spacing[4],
      }}
    >
      <div style={{ maxWidth: '720px', margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: theme.spacing[2],
            justifyContent: 'flex-end',
            marginBottom: theme.spacing[4],
          }}
        >
          <Button href={webUrl} target="_blank" rel="noopener noreferrer">
            {t('Open web page')}
          </Button>
          {isNonEmptyString(preview.pdfUrl) && (
            <Button
              href={preview.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t('Download PDF')}
            </Button>
          )}
        </div>
        <div
          style={{
            background: '#ffffff',
            color: '#1f2430',
            padding: '7%',
            borderRadius: theme.border.radius.md,
            overflowWrap: 'anywhere',
          }}
        >
          <Markdown content={preview.content} />
        </div>
      </div>
    </div>
  );
};

const DocumentViewer = () => {
  const { t } = useTranslate();
  const selectedRecordIds = useSelectedRecordIds();
  const recordId = selectedRecordIds.length === 1 ? selectedRecordIds[0] : null;

  return isNonEmptyString(recordId) ? (
    <DocumentPreview key={recordId} recordId={recordId} />
  ) : (
    <Text>{t('Open a document to preview it here.')}</Text>
  );
};

export default defineFrontComponent({
  universalIdentifier: DOCUMENT_VIEWER_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'document-viewer',
  description: 'Renders a generated document as a styled, printable preview.',
  component: DocumentViewer,
});
