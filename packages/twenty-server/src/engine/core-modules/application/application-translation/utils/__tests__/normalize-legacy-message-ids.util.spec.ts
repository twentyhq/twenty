import { normalizeLegacyMessageIds } from 'src/engine/core-modules/application/application-translation/utils/normalize-legacy-message-ids.util';

describe('normalizeLegacyMessageIds', () => {
  // 'A company' hashes to kZR6+h under Lingui 5 and kZR6-h under Lingui 6
  it('maps a Lingui 5 id to its Lingui 6 form', () => {
    expect(normalizeLegacyMessageIds({ 'kZR6+h': 'Une entreprise' })).toEqual({
      'kZR6-h': 'Une entreprise',
    });
  });

  it('keeps ids that are already in the Lingui 6 form', () => {
    expect(
      normalizeLegacyMessageIds({ 'ab_c-1': 'Bonjour', abcdef: 'Salut' }),
    ).toEqual({ 'ab_c-1': 'Bonjour', abcdef: 'Salut' });
  });

  it('converts both legacy characters', () => {
    expect(normalizeLegacyMessageIds({ 'a+b/c+': 'Merci' })).toEqual({
      'a-b_c-': 'Merci',
    });
  });
});
