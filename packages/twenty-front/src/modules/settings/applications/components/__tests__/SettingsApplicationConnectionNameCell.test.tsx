import { render, screen } from '@testing-library/react';

import { SettingsApplicationConnectionNameCell } from '@/settings/applications/components/SettingsApplicationConnectionNameCell';

const renderCell = (logoUrl: string | null) =>
  render(
    <SettingsApplicationConnectionNameCell
      connection={{ name: 'Ada Lovelace', handle: '+33612345678' }}
      connectionProvider={{ displayName: 'WhatsApp', logoUrl }}
    />,
  );

describe('SettingsApplicationConnectionNameCell', () => {
  it('should show the connection provider logo before the connection name', () => {
    renderCell('https://example.com/whatsapp.svg');

    const logo = screen.getByRole('img', { name: 'WhatsApp' });
    const name = screen.getByText('Ada Lovelace');

    expect(
      logo.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText('+33612345678')).toBeInTheDocument();
  });

  it('should show no logo when the connection provider has none', () => {
    renderCell(null);

    expect(
      screen.queryByRole('img', { name: 'WhatsApp' }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
  });
});
