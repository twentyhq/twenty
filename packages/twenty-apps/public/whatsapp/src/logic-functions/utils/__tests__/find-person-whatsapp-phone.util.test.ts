import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type WhatsappPersonRecord } from 'src/types/whatsapp-person-record.type';

const mocks = vi.hoisted(() => ({ query: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = mocks.query;
  },
}));

const { findPersonWhatsappPhone } =
  await import('src/logic-functions/utils/find-person-whatsapp-phone.util');

const mockPhones = (phones: WhatsappPersonRecord['phones']) =>
  mocks.query.mockResolvedValue({
    people: { edges: [{ node: { id: 'person-1', phones } }] },
  });

describe('findPersonWhatsappPhone', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the primary phone with its calling code', async () => {
    mockPhones({
      primaryPhoneCallingCode: '+33',
      primaryPhoneNumber: '612345678',
      additionalPhones: [],
    });

    await expect(findPersonWhatsappPhone('person-1')).resolves.toBe(
      '+33612345678',
    );
    expect(mocks.query).toHaveBeenCalledTimes(1);
  });

  it('falls back to an additional phone when the primary one has no calling code', async () => {
    mockPhones({
      primaryPhoneCallingCode: '',
      primaryPhoneNumber: '612345678',
      additionalPhones: [{ callingCode: '+1', number: '4155550123' }],
    });

    await expect(findPersonWhatsappPhone('person-1')).resolves.toBe(
      '+14155550123',
    );
    expect(mocks.query).toHaveBeenCalledTimes(1);
  });

  it('returns null for a person without a phone', async () => {
    mocks.query.mockResolvedValue({ people: { edges: [] } });

    await expect(findPersonWhatsappPhone('person-1')).resolves.toBeNull();
    expect(mocks.query).toHaveBeenCalledTimes(1);
  });
});
