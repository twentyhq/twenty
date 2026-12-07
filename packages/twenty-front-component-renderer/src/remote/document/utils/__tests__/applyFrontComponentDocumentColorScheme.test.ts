import { applyFrontComponentDocumentColorScheme } from '@/remote/document/utils/applyFrontComponentDocumentColorScheme';

describe('applyFrontComponentDocumentColorScheme', () => {
  it('should switch the root element between twenty-ui themes', () => {
    applyFrontComponentDocumentColorScheme('dark');

    expect(document.documentElement.className).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');

    applyFrontComponentDocumentColorScheme('light');

    expect(document.documentElement.className).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
  });
});
