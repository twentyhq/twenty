import { type CallToolResult } from '@modelcontextprotocol/client';
import { type App } from '@modelcontextprotocol/ext-apps';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import { z } from 'zod';

const previewResultSchema = z.object({
  success: z.literal(true),
  result: z.object({ draftId: z.uuid() }),
});

export const renderFrontComponentDraftReview = ({
  app,
  workspaceUrl,
  result,
}: {
  app: Pick<App, 'openLink'>;
  workspaceUrl: string;
  result: CallToolResult;
}) => {
  document.body.replaceChildren();
  const preview = previewResultSchema.safeParse(result.structuredContent);

  if (result.isError || !preview.success) {
    return;
  }

  const url = new URL(
    getAppPath(AppPath.FrontComponentReview, {
      draftId: preview.data.result.draftId,
    }),
    workspaceUrl,
  );
  const review = document.createElement('button');
  review.textContent = 'Review and save in Twenty';
  review.onclick = () => void app.openLink({ url: url.toString() });

  const frame = document.createElement('iframe');
  frame.title = 'Component preview';
  frame.src = url.toString();
  frame.style.cssText = 'border:0;width:100%;height:420px';
  frame.hidden = true;

  const onReady = (event: MessageEvent) => {
    if (
      event.source === frame.contentWindow &&
      event.origin === url.origin &&
      event.data === 'twenty-component-preview-ready'
    ) {
      frame.hidden = false;
      window.removeEventListener('message', onReady);
    }
  };

  window.addEventListener('message', onReady);
  document.body.append(frame, review);

  return () => window.removeEventListener('message', onReady);
};
