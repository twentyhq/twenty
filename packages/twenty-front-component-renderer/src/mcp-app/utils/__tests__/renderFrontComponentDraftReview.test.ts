import { renderFrontComponentDraftReview } from '@/mcp-app/utils/renderFrontComponentDraftReview';

describe('renderFrontComponentDraftReview', () => {
  it('uses the workspace origin and waits for the matching frame before showing the draft', () => {
    const draftId = '20202020-0000-4000-8000-000000000001';
    const workspaceUrl = 'https://acme.example.com';
    const openLink = jest.fn();
    const dispose = renderFrontComponentDraftReview({
      workspaceUrl,
      app: { openLink },
      result: {
        content: [],
        structuredContent: {
          success: true,
          result: { draftId, reviewUrl: 'https://other.example.com' },
        },
      },
    });
    const frame = document.querySelector('iframe');
    const url = `${workspaceUrl}/component-review/${draftId}`;
    expect(frame?.src).toBe(url);
    expect(frame?.hidden).toBe(true);
    document.querySelector('button')?.click();
    expect(openLink).toHaveBeenCalledWith({ url });

    const notify = (origin: string) =>
      window.dispatchEvent(
        new MessageEvent('message', {
          source: frame?.contentWindow,
          origin,
          data: 'twenty-component-preview-ready',
        }),
      );
    notify('https://other.example.com');
    expect(frame?.hidden).toBe(true);
    notify(workspaceUrl);
    expect(frame?.hidden).toBe(false);
    dispose?.();
  });
});
