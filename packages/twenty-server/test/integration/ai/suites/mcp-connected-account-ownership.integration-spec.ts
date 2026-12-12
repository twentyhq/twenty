import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';

import { CONNECTED_ACCOUNT_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/connected-account-data-seeds.constant';

const JONY_USER_SCOPED_CONNECTED_ACCOUNT_ID =
  CONNECTED_ACCOUNT_DATA_SEED_IDS.JONY;

describe('Connected account ownership in AI tools through MCP (integration)', () => {
  it('refuses send_email from another member USER-scoped connected account', async () => {
    const output = await executeToolThroughMcp({
      toolName: 'send_email',
      toolArguments: {
        recipients: { to: 'customer@example.com' },
        subject: 'Subject',
        body: { type: 'text', text: 'Hello' },
        connectedAccountId: JONY_USER_SCOPED_CONNECTED_ACCOUNT_ID,
      },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(output.success).toBe(false);
    expect(output.error).toBe(
      `No connected account found for id '${JONY_USER_SCOPED_CONNECTED_ACCOUNT_ID}'`,
    );
  });

  it('refuses create_calendar_event on another member USER-scoped connected account', async () => {
    const output = await executeToolThroughMcp({
      toolName: 'create_calendar_event',
      toolArguments: {
        title: 'Event',
        startsAt: '2026-07-01T15:00:00Z',
        endsAt: '2026-07-01T16:00:00Z',
        connectedAccountId: JONY_USER_SCOPED_CONNECTED_ACCOUNT_ID,
      },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(output.success).toBe(false);
    expect(output.error).toBe(
      `No connected account found for id '${JONY_USER_SCOPED_CONNECTED_ACCOUNT_ID}'`,
    );
  });
});
