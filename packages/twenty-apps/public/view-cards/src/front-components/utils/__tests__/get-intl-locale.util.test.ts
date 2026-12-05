import { describe, expect, it } from 'vitest';

import { getIntlLocale } from 'src/front-components/utils/get-intl-locale.util';

describe('getIntlLocale', () => {
  it('keeps valid locales', () => {
    expect(getIntlLocale('fr-FR')).toBe('fr-FR');
  });

  it('falls back to the runtime locale for tags Intl rejects', () => {
    expect(getIntlLocale('pseudo_en')).toBeUndefined();
  });
});
