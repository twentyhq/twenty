import { t } from '@lingui/core/macro';

export const getDeleteCoreWebhooksConfirmationContent = (
  numberOfCoreWebhooks: number,
) =>
  numberOfCoreWebhooks === 1
    ? {
        title: t`Delete webhook?`,
        subtitle: t`This permanently deletes this webhook. Its endpoint will stop receiving events. This action cannot be undone.`,
        confirmButtonText: t`Delete webhook`,
      }
    : {
        title: t`Delete ${numberOfCoreWebhooks} webhooks?`,
        subtitle: t`This permanently deletes these ${numberOfCoreWebhooks} webhooks. Their endpoints will stop receiving events. This action cannot be undone.`,
        confirmButtonText: t`Delete webhooks`,
      };
