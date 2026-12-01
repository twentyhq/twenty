import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PERSON_METADATA } from '../../../testing/objectMetadataFixtures';
import { fetchObjectMetadata } from '../fetchObjectMetadata';

const api = vi.hoisted(() => ({
  requireFreshSession: vi.fn(),
  requestGraphql: vi.fn(),
}));

vi.mock('../../requireFreshSession', () => ({
  requireFreshSession: api.requireFreshSession,
}));
vi.mock('../../requestGraphql', () => ({
  requestGraphql: api.requestGraphql,
}));

const signInTo = (issuer: string) =>
  api.requireFreshSession.mockResolvedValue({ issuer });

const respondWith = (objectMetadataItems: unknown[]) =>
  api.requestGraphql.mockResolvedValueOnce({
    objects: { edges: objectMetadataItems.map((node) => ({ node })) },
  });

describe('fetchObjectMetadata', () => {
  beforeEach(() => {
    api.requestGraphql.mockReset();
  });

  it('fetches the data model once per workspace', async () => {
    signInTo('https://reuse.twenty.com');
    respondWith([PERSON_METADATA]);

    expect(await fetchObjectMetadata()).toEqual([PERSON_METADATA]);
    expect(await fetchObjectMetadata()).toEqual([PERSON_METADATA]);
    expect(api.requestGraphql).toHaveBeenCalledTimes(1);
  });

  it('fetches again after a failed request', async () => {
    signInTo('https://retry.twenty.com');
    api.requestGraphql.mockRejectedValueOnce(new Error('Network down'));
    respondWith([PERSON_METADATA]);

    await expect(fetchObjectMetadata()).rejects.toThrow('Network down');
    expect(await fetchObjectMetadata()).toEqual([PERSON_METADATA]);
    expect(api.requestGraphql).toHaveBeenCalledTimes(2);
  });

  it('keeps each workspace separate', async () => {
    signInTo('https://first.twenty.com');
    respondWith([PERSON_METADATA]);
    await fetchObjectMetadata();

    signInTo('https://second.twenty.com');
    respondWith([]);

    expect(await fetchObjectMetadata()).toEqual([]);

    signInTo('https://first.twenty.com');

    expect(await fetchObjectMetadata()).toEqual([PERSON_METADATA]);
    expect(api.requestGraphql).toHaveBeenCalledTimes(2);
  });
});
