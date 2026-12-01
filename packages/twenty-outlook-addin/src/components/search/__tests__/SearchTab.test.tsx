import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SearchTab } from '../SearchTab';

const api = vi.hoisted(() => ({
  searchRecords: vi.fn(),
  fetchRecordDetails: vi.fn(),
}));

vi.mock('../../../utils/records/searchRecords', () => ({
  searchRecords: api.searchRecords,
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

describe('SearchTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.searchRecords.mockResolvedValue([ada]);
    api.fetchRecordDetails.mockResolvedValue({
      summary: ada,
      createdAt: null,
      emails: ['ada@acme.example'],
      phones: [],
      fields: [
        {
          name: 'jobTitle',
          label: 'Job Title',
          value: 'CTO',
          linkedRecord: null,
        },
      ],
      relations: [],
    });
  });

  it('opens a result and goes back to the same results', async () => {
    render(<SearchTab frontendUrl="https://acme.twenty.com" />);

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search Twenty' }),
      'ada',
    );

    await userEvent.click(
      await screen.findByRole('button', { name: /Ada Lovelace/ }),
    );

    const page = await screen.findByRole('article', { name: 'Ada Lovelace' });

    expect(page).toHaveTextContent('CTO');
    expect(
      screen.getByRole('link', { name: 'Open in Twenty' }),
    ).toHaveAttribute('href', 'https://acme.twenty.com/object/person/person-1');
    expect(api.searchRecords).toHaveBeenCalledTimes(1);
    expect(api.searchRecords).toHaveBeenCalledWith('ada');

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('article', { name: 'Ada Lovelace' }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole('searchbox', { name: 'Search Twenty' }),
    ).toHaveValue('ada');
    expect(screen.getByRole('button', { name: /Ada Lovelace/ })).toBeVisible();
    expect(api.searchRecords).toHaveBeenCalledTimes(1);
  });
});
