import { describe, expect, it } from 'vitest';

import { resolveTeamsChannelTenantId } from 'src/features/chat/logic-functions/utils/resolve-teams-channel-tenant-id';

describe('resolveTeamsChannelTenantId', () => {
  it('should use the tenant from the channel link when this workspace holds it', () => {
    expect(
      resolveTeamsChannelTenantId({
        channelTenantId: 'tenant-2',
        heldTenantIds: ['tenant-1', 'tenant-2'],
      }),
    ).toEqual({ success: true, tenantId: 'tenant-2' });
  });

  it('should refuse a channel whose tenant this workspace does not hold', () => {
    expect(
      resolveTeamsChannelTenantId({
        channelTenantId: 'tenant-of-another-workspace',
        heldTenantIds: ['tenant-1'],
      }),
    ).toEqual({
      success: false,
      error: expect.stringContaining('not connected to this workspace'),
    });
  });

  it('should fall back to the only held tenant for a raw channel ID', () => {
    expect(
      resolveTeamsChannelTenantId({
        channelTenantId: undefined,
        heldTenantIds: ['tenant-1'],
      }),
    ).toEqual({ success: true, tenantId: 'tenant-1' });
  });

  it('should ask for the link when a raw channel ID could belong to several tenants', () => {
    expect(
      resolveTeamsChannelTenantId({
        channelTenantId: undefined,
        heldTenantIds: ['tenant-1', 'tenant-2'],
      }),
    ).toEqual({
      success: false,
      error: expect.stringContaining('Paste the channel link'),
    });
  });

  it('should fail when this workspace holds no tenant', () => {
    expect(
      resolveTeamsChannelTenantId({
        channelTenantId: 'tenant-1',
        heldTenantIds: [],
      }),
    ).toEqual({
      success: false,
      error: expect.stringContaining('No Microsoft organization'),
    });
  });
});
