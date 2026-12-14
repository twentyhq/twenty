import { isFrontComponentPublishApproved } from 'src/engine/metadata-modules/ai/ai-front-component/utils/is-front-component-publish-approved.util';

describe('isFrontComponentPublishApproved', () => {
  it('should approve a publish the user approved in the Twenty chat', () => {
    expect(
      isFrontComponentPublishApproved({
        approvedToolName: 'publish_front_component',
      }),
    ).toBe(true);
  });

  it('should approve a publish called by an MCP client', () => {
    expect(isFrontComponentPublishApproved({ isMcpClientCall: true })).toBe(
      true,
    );
  });

  it('should refuse a chat call without approval', () => {
    expect(isFrontComponentPublishApproved({})).toBe(false);
  });

  it('should refuse a chat call that approved another tool', () => {
    expect(
      isFrontComponentPublishApproved({ approvedToolName: 'send_email' }),
    ).toBe(false);
  });
});
