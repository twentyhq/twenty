import { describe, expect, it, vi } from 'vitest';

vi.mock('twenty-sdk/front-component', () => ({
  t: (message: string, values: Record<string, unknown> = {}) =>
    message.replace(/\{(\w+)\}/g, (_, key) => String(values[key])),
}));

const { buildLinkedinPeopleEnrichmentSnackbar } =
  await import('src/front-components/utils/build-linkedin-people-enrichment-snackbar.util');

describe('buildLinkedinPeopleEnrichmentSnackbar', () => {
  it('asks to turn enrichment on when no account allows it', () => {
    expect(
      buildLinkedinPeopleEnrichmentSnackbar({
        isEnrichmentAvailable: false,
        enrichedCount: 0,
        results: [],
      }),
    ).toEqual({
      message: 'Turn on enrichment in your LinkedIn settings to enrich people.',
      variant: 'error',
    });
  });

  it('counts the enriched people', () => {
    expect(
      buildLinkedinPeopleEnrichmentSnackbar({
        isEnrichmentAvailable: true,
        enrichedCount: 2,
        results: [
          { personId: 'a', status: 'ENRICHED', updatedFields: ['email'] },
          { personId: 'b', status: 'ENRICHED', updatedFields: ['jobTitle'] },
          { personId: 'c', status: 'NO_EMPTY_FIELD', updatedFields: [] },
        ],
      }).message,
    ).toBe('2 people enriched from LinkedIn.');
  });

  it('warns about people left for later', () => {
    expect(
      buildLinkedinPeopleEnrichmentSnackbar({
        isEnrichmentAvailable: true,
        enrichedCount: 1,
        results: [
          { personId: 'a', status: 'ENRICHED', updatedFields: ['email'] },
          { personId: 'b', status: 'LOOKUP_LIMIT_REACHED', updatedFields: [] },
        ],
      }),
    ).toEqual({
      message: '1 enriched, 1 could not be enriched now. Try again later.',
      variant: 'error',
    });
  });

  it('asks for a LinkedIn link when none of the people has one', () => {
    expect(
      buildLinkedinPeopleEnrichmentSnackbar({
        isEnrichmentAvailable: true,
        enrichedCount: 0,
        results: [
          { personId: 'a', status: 'NO_LINKEDIN_PROFILE', updatedFields: [] },
        ],
      }).message,
    ).toBe('Add a LinkedIn link to enrich people.');
  });
});
