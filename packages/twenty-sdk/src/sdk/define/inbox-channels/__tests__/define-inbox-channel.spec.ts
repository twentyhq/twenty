import { defineInboxChannel } from '@/sdk/define/inbox-channels/define-inbox-channel';

const INBOX_CHANNEL_CONFIG = {
  universalIdentifier: '3d1f6a2e-8b4c-4e7a-9c2d-5f6a7b8c9d0e',
  name: 'Factory',
  icon: 'IconBuildingFactory2',
};

describe('defineInboxChannel', () => {
  it('should accept a named channel', () => {
    const result = defineInboxChannel(INBOX_CHANNEL_CONFIG);

    expect(result.success).toBe(true);
    expect(result.config).toEqual(INBOX_CHANNEL_CONFIG);
  });

  it('should refuse a blank name', () => {
    const result = defineInboxChannel({ ...INBOX_CHANNEL_CONFIG, name: '  ' });

    expect(result.success).toBe(false);
    expect(result.errors).toEqual(['InboxChannel must have a name']);
  });

  it('should list each role once', () => {
    const result = defineInboxChannel({
      ...INBOX_CHANNEL_CONFIG,
      roleUniversalIdentifiers: ['role', 'role'],
    });

    expect(result.config.roleUniversalIdentifiers).toEqual(['role']);
  });
});
