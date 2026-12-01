import { render, screen, within } from '@testing-library/react';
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
    displayName: 'Ada Lovelace',
    emailAddress: 'ada@acme.example',
  }),
}));
vi.mock('../../../utils/records/findContactMatches', () => ({
  findContactMatches: api.findContactMatches,
}));
vi.mock('../../../utils/records/fetchRecordDetails', () => ({
  fetchRecordDetails: api.fetchRecordDetails,
}));

const ada = {
  objectName: 'person',
  objectLabel: 'Person',
  id: 'person-1',
  label: 'Ada Lovelace',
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
    summary: ada,
    createdAt: null,
    emails: ['ada@acme.example'],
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
      {
        name: 'people',
        label: 'People',
        icon: null,
        records: [ada],
        totalCount: 1,
      },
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
      people: [ada],
      companies: [],
    });

    render(
      <ContactTab
        frontendUrl="https://acme.twenty.com"
        isAssistantBusy={false}
        onAskAssistant={vi.fn()}
      />,
    );

    expect(
      await screen.findByRole('article', { name: 'Ada Lovelace' }),
    ).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: /Twenty/ }));

    const companyPage = await screen.findByRole('article', { name: 'Twenty' });

    expect(
      within(
        within(companyPage).getByRole('region', { name: 'People' }),
      ).getByRole('button', { name: 'Ada Lovelace' }),
    ).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(screen.getByRole('article', { name: 'Ada Lovelace' })).toBeVisible();
    expect(api.findContactMatches).toHaveBeenCalledTimes(1);
  });

  it('offers to add an unknown sender through the assistant', async () => {
    api.findContactMatches.mockResolvedValue({ people: [], companies: [] });
    const onAskAssistant = vi.fn();

    render(
      <ContactTab
        frontendUrl="https://acme.twenty.com"
        isAssistantBusy={false}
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
      expect.stringContaining('the person I am emailing with'),
    );
  });
});
