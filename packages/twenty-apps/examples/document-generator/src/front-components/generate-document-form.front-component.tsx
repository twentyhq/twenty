import { isNonEmptyString } from '@sniptt/guards';
import { useCallback, useEffect, useState } from 'react';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { RestApiClient, RestApiClientError } from 'twenty-client-sdk/rest';
import { defineFrontComponent } from 'twenty-sdk/define';
import {
  closeSidePanel,
  enqueueSnackbar,
  unmountFrontComponent,
  useSelectedRecordIds,
  useTranslate,
} from 'twenty-sdk/front-component';
import { Callout } from 'twenty-ui/components/feedback';
import { LightButton, MainButton } from 'twenty-ui/components/input';
import { Button, Field, Select } from 'twenty-ui/primitives/input';
import { Text } from 'twenty-ui/primitives/typography';
import { useTheme } from 'twenty-ui/theme';

import {
  GENERATE_DOCUMENT_FORM_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  TEMPLATE_TARGET_PERSON,
} from 'src/constants/universal-identifiers';
import { type GenerateDocumentResult } from 'src/logic-functions/handlers/generate-document-handler';

type TemplateOption = { value: string; label: string };

const GenerateDocumentForm = () => {
  const { t } = useTranslate();
  const theme = useTheme();
  const selectedRecordIds = useSelectedRecordIds();
  const recordId = selectedRecordIds.length === 1 ? selectedRecordIds[0] : null;
  const [templates, setTemplates] = useState<TemplateOption[]>([]);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string>();
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadFailed, setHasLoadFailed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadTemplates = useCallback(
    async (after?: string) => {
      setIsLoading(true);
      setHasLoadFailed(false);

      try {
        const isNextPage = isNonEmptyString(after);
        const { documentTemplates } = await new CoreApiClient().query({
          documentTemplates: {
            __args: {
              filter: { target: { eq: TEMPLATE_TARGET_PERSON } },
              first: 100,
              ...(isNextPage ? { after } : {}),
            },
            edges: { node: { id: true, name: true } },
            pageInfo: { hasNextPage: true, endCursor: true },
          },
        });

        const options: TemplateOption[] = documentTemplates.edges.map(
          ({ node }: { node: { id: string; name?: string | null } }) => ({
            value: node.id,
            label: node.name || t('Untitled template'),
          }),
        );
        const { hasNextPage, endCursor } = documentTemplates.pageInfo;

        setTemplates((current) =>
          isNextPage ? [...current, ...options] : options,
        );
        setTemplateId((current) =>
          isNextPage ? current : (options[0]?.value ?? null),
        );
        setNextCursor(hasNextPage ? (endCursor ?? undefined) : undefined);
      } catch {
        setHasLoadFailed(true);
      } finally {
        setIsLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    if (isNonEmptyString(recordId)) {
      void loadTemplates();
    }
  }, [loadTemplates, recordId]);

  const handleClose = () => {
    unmountFrontComponent();
    closeSidePanel();
  };

  const handleGenerate = async () => {
    if (
      !isNonEmptyString(templateId) ||
      !isNonEmptyString(recordId) ||
      isSubmitting
    ) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await new RestApiClient().post<GenerateDocumentResult>(
        '/s/documents/generate',
        { templateId, recordId },
      );

      if (!result.success) {
        await enqueueSnackbar({ message: result.message, variant: 'error' });

        return;
      }

      const missingCount = result.missingTokens?.length ?? 0;

      await enqueueSnackbar({
        message: missingCount
          ? t('{message} Review missing values ({count}).', {
              message: result.message,
              count: missingCount,
            })
          : result.message,
        variant: 'success',
      });

      handleClose();
    } catch (error) {
      await enqueueSnackbar({
        message:
          error instanceof RestApiClientError && error.status === 404
            ? t(
                'The person or template is unavailable. Reopen the form to refresh your choices.',
              )
            : t(
                'Could not confirm generation. Check Documents before trying again.',
              ),
        variant: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isNonEmptyString(recordId)) {
    return (
      <Callout
        status="warning"
        title={t('Select one person to generate a document.')}
      />
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: theme.spacing[3],
        padding: theme.spacing[4],
      }}
    >
      {hasLoadFailed && (
        <Callout
          role="alert"
          status="error"
          title={t('Could not load templates.')}
          action={
            <Callout.Action
              onClick={() => loadTemplates(nextCursor)}
              disabled={isSubmitting}
            >
              {t('Retry')}
            </Callout.Action>
          }
        />
      )}
      {isLoading && <Text role="status">{t('Loading templates…')}</Text>}
      {!isLoading && !hasLoadFailed && templates.length === 0 && (
        <Callout
          role="status"
          status="neutral"
          title={t('No person templates yet')}
          description={t(
            'Open Templates and create a template with the Person target.',
          )}
        />
      )}
      {templates.length > 0 && (
        <Field.Root name="template">
          <Field.Label>{t('Template')}</Field.Label>
          <Select.Root<string>
            items={templates}
            value={templateId}
            onValueChange={setTemplateId}
            disabled={isSubmitting}
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Icon />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner alignItemWithTrigger={false}>
                <Select.Popup>
                  {templates.map(({ value, label }) => (
                    <Select.Item key={value} value={value}>
                      <Select.ItemText>{label}</Select.ItemText>
                      <Select.ItemIndicator />
                    </Select.Item>
                  ))}
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
          <Field.Description>
            {t('Twenty fills the template with the selected person’s data.')}
          </Field.Description>
        </Field.Root>
      )}
      {isNonEmptyString(nextCursor) && !isLoading && !hasLoadFailed && (
        <LightButton
          onClick={() => loadTemplates(nextCursor)}
          disabled={isSubmitting}
        >
          {t('Load more templates')}
        </LightButton>
      )}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          flexWrap: 'wrap',
          gap: theme.spacing[2],
        }}
      >
        <Button onClick={handleClose} disabled={isSubmitting}>
          {t('Cancel')}
        </Button>
        <MainButton
          color="accent"
          onClick={handleGenerate}
          disabled={!isNonEmptyString(templateId) || isLoading}
          loading={isSubmitting}
        >
          {t('Generate')}
        </MainButton>
      </div>
    </div>
  );
};

export default defineFrontComponent({
  universalIdentifier:
    GENERATE_DOCUMENT_FORM_FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'generate-document-form',
  description: 'Form to generate a document from a template for a person.',
  component: GenerateDocumentForm,
});
