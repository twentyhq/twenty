import { render, screen } from '@testing-library/react';

import { MarkdownImage } from '@/ai-chat/message-content/components/MarkdownImage';
import { REACT_APP_SERVER_BASE_URL } from '~/config';

jest.mock('@/ai-chat/message-content/components/InternalMarkdownLink', () => ({
  InternalMarkdownLink: () => null,
}));

describe('MarkdownImage', () => {
  it('should render a link instead of loading an image from another origin', () => {
    const externalUrl = 'https://evil.example/p?d=1';

    render(<MarkdownImage src={externalUrl} alt="x" />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'x' })).toHaveAttribute(
      'href',
      externalUrl,
    );
  });

  it('should render the image when it is served from the server origin', () => {
    const serverFileUrl = `${REACT_APP_SERVER_BASE_URL}/files/image.png?token=abc`;

    render(<MarkdownImage src={serverFileUrl} alt="Workspace file" />);

    expect(screen.getByRole('img', { name: 'Workspace file' })).toHaveAttribute(
      'src',
      serverFileUrl,
    );
  });

  it('should not load an image from a data URL', () => {
    render(<MarkdownImage src="data:image/png;base64,AAAA" alt="Inline" />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('Inline')).toBeInTheDocument();
  });
});
