import { describe, expect, it } from 'vitest';

import { getIntlLocale } from 'src/front-components/utils/get-intl-locale.util';

describe('getIntlLocale', () => {
  it('keeps valid locales', () => {
    expect(getIntlLocale('fr-FR')).toBe('fr-FR');
  });

  it('returns no locale for tags Intl rejects, leaving Intl on its default', () => {
    expect(getIntlLocale('pseudo_en')).toBeUndefined();
  });
});
