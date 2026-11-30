import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type RecordDetails } from '../../../types/RecordDetails';
import { ContactTab } from '../ContactTab';

const api = vi.hoisted(() => ({
  findContactMatches: vi.fn(),
  fetchRecordDetails: vi.fn(),
}));

vi.mock('../../../hooks/useContactAddress', () => ({
  useContactAddress: () => ({
    displayName: 'Charles Bochet',
    emailAddress: 'charles@twenty.com',
  }),
}));
vi.mock('../../../utils/records/findContactMatches', () => ({
  findContactMatches: api.findContactMatches,
}));
vi.mock('../../../utils/records/fetchRecordDetails', () => ({
  fetchRecordDetails: api.fetchRecordDetails,
}));

const charles = {
  objectName: 'person',
  objectLabel: 'Person',
  id: 'person-1',
  label: 'Charles Bochet',
  imageUrl: null,
};

const twenty = {
  objectName: 'company',
  objectLabel: 'Company',
  id: 'company-1',
  label: 'Twenty',
  imageUrl: null,
};

const detailsByRecordId: Record<string, RecordDetails> = {
  'person-1': {
    summary: charles,
    createdAt: null,
    emails: ['charles@twenty.com'],
    phones: [],
    fields: [
      {
        name: 'company',
        label: 'Company',
        icon: null,
        value: 'Twenty',
        linkedRecord: twenty,
      },
    ],
    relations: [],
  },
  'company-1': {
    summary: twenty,
    createdAt: null,
    emails: [],
    phones: [],
    fields: [],
    relations: [
      { name: 'people', label: 'People', icon: null, records: [charles] },
    ],
  },
};

describe('ContactTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchRecordDetails.mockImplementation(async ({ recordId }) => ({
      ...detailsByRecordId[recordId],
    }));
  });

  it('shows the sender, opens their company and comes back', async () => {
    api.findContactMatches.mockResolvedValue({
      people: [charles],
      companies: [],
    });

    render(
      <ContactTab
        frontendUrl="https://acme.twenty.com"
        onAskAssistant={vi.fn()}
      />,
    );

    expect(
      await screen.findByRole('article', { name: 'Charles Bochet' }),
    ).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: /Twenty/ }));

    expect(
      await screen.findByRole('article', { name: 'Twenty' }),
    ).toHaveTextContent('People');

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(
      screen.getByRole('article', { name: 'Charles Bochet' }),
    ).toBeVisible();
    expect(api.findContactMatches).toHaveBeenCalledTimes(1);
  });

  it('offers to add an unknown sender through the assistant', async () => {
    api.findContactMatches.mockResolvedValue({ people: [], companies: [] });
    const onAskAssistant = vi.fn();

    render(
      <ContactTab
        frontendUrl="https://acme.twenty.com"
        onAskAssistant={onAskAssistant}
      />,
    );

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Ask the assistant to add them',
      }),
    );

    expect(onAskAssistant).toHaveBeenCalledTimes(1);
    expect(onAskAssistant).toHaveBeenCalledWith(
      expect.stringContaining('charles@twenty.com'),
    );
  });
});
