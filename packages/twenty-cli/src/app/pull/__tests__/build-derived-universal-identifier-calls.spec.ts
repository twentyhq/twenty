import { buildDerivedUniversalIdentifierCalls } from '@/app/pull/build-derived-universal-identifier-calls';
import {
  getFieldUniversalIdentifier,
  getInitialObjectViewUniversalIdentifier,
  getSystemRecordPageLayoutUniversalIdentifier,
  getSystemViewFieldUniversalIdentifier,
  getSystemViewUniversalIdentifier,
  getViewFieldUniversalIdentifier,
} from 'twenty-shared/application';
import { describe, expect, it } from 'vitest';

const APPLICATION_UNIVERSAL_IDENTIFIER = 'c6d53553-10ec-4f7a-b49c-f8fd8e19351c';
const OBJECT_UNIVERSAL_IDENTIFIER = 'ee01aba1-2ac0-4ff6-8d15-da6882186d24';

const HELPERS = {
  getFieldUniversalIdentifier,
  getInitialObjectViewUniversalIdentifier,
  getSystemRecordPageLayoutUniversalIdentifier,
  getSystemViewFieldUniversalIdentifier,
  getSystemViewUniversalIdentifier,
  getViewFieldUniversalIdentifier,
};

const createdAtUniversalIdentifier = getFieldUniversalIdentifier({
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: OBJECT_UNIVERSAL_IDENTIFIER,
  name: 'createdAt',
});
const initialViewUniversalIdentifier = getInitialObjectViewUniversalIdentifier({
  viewApplicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: OBJECT_UNIVERSAL_IDENTIFIER,
});
const indexViewUniversalIdentifier = getSystemViewUniversalIdentifier({
  objectMetadataApplicationUniversalIdentifier:
    APPLICATION_UNIVERSAL_IDENTIFIER,
  objectUniversalIdentifier: OBJECT_UNIVERSAL_IDENTIFIER,
  viewKey: 'INDEX',
});

describe('buildDerivedUniversalIdentifierCalls', () => {
  it('should map the system fields, system views and record page layout of every object to the helper call that derives them', () => {
    const calls = buildDerivedUniversalIdentifierCalls({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      manifests: [
        { objects: [{ universalIdentifier: OBJECT_UNIVERSAL_IDENTIFIER }] },
      ],
      helpers: HELPERS,
    });

    expect(calls.get(createdAtUniversalIdentifier)).toEqual({
      helperName: 'getFieldUniversalIdentifier',
      argument: {
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        objectUniversalIdentifier: OBJECT_UNIVERSAL_IDENTIFIER,
        name: 'createdAt',
      },
    });
    expect(calls.get(indexViewUniversalIdentifier)?.helperName).toBe(
      'getSystemViewUniversalIdentifier',
    );
    expect(calls.get(initialViewUniversalIdentifier)?.helperName).toBe(
      'getInitialObjectViewUniversalIdentifier',
    );
    expect(
      calls.get(
        getSystemRecordPageLayoutUniversalIdentifier({
          objectMetadataApplicationUniversalIdentifier:
            APPLICATION_UNIVERSAL_IDENTIFIER,
          objectUniversalIdentifier: OBJECT_UNIVERSAL_IDENTIFIER,
        }),
      )?.helperName,
    ).toBe('getSystemRecordPageLayoutUniversalIdentifier');
  });

  it('should include objects that are only referenced by a view, such as a standard object', () => {
    const calls = buildDerivedUniversalIdentifierCalls({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      manifests: [
        {
          views: [
            {
              universalIdentifier: initialViewUniversalIdentifier,
              objectUniversalIdentifier: OBJECT_UNIVERSAL_IDENTIFIER,
            },
          ],
        },
      ],
      helpers: HELPERS,
    });

    expect(calls.has(initialViewUniversalIdentifier)).toBe(true);
  });

  it('should map a view field only when its identifier is the one derived from its view and field', () => {
    const derivedViewFieldUniversalIdentifier = getViewFieldUniversalIdentifier(
      {
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        viewUniversalIdentifier: initialViewUniversalIdentifier,
        fieldMetadataUniversalIdentifier: createdAtUniversalIdentifier,
      },
    );
    const randomViewFieldUniversalIdentifier =
      '6b2d0f3e-8c1a-4e7b-9f2d-1a3c5e7b9d0f';

    const calls = buildDerivedUniversalIdentifierCalls({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      manifests: [
        {
          views: [
            {
              universalIdentifier: initialViewUniversalIdentifier,
              objectUniversalIdentifier: OBJECT_UNIVERSAL_IDENTIFIER,
              fields: [
                {
                  universalIdentifier: derivedViewFieldUniversalIdentifier,
                  fieldMetadataUniversalIdentifier:
                    createdAtUniversalIdentifier,
                },
                {
                  universalIdentifier: randomViewFieldUniversalIdentifier,
                  fieldMetadataUniversalIdentifier:
                    createdAtUniversalIdentifier,
                },
              ],
            },
          ],
        },
      ],
      helpers: HELPERS,
    });

    expect(calls.get(derivedViewFieldUniversalIdentifier)).toEqual({
      helperName: 'getViewFieldUniversalIdentifier',
      argument: {
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        viewUniversalIdentifier: initialViewUniversalIdentifier,
        fieldMetadataUniversalIdentifier: createdAtUniversalIdentifier,
      },
    });
    expect(calls.has(randomViewFieldUniversalIdentifier)).toBe(false);
  });

  it('should derive a standalone view field of a system view with the system view field helper', () => {
    const systemViewFieldUniversalIdentifier =
      getSystemViewFieldUniversalIdentifier({
        fieldMetadataApplicationUniversalIdentifier:
          APPLICATION_UNIVERSAL_IDENTIFIER,
        viewUniversalIdentifier: indexViewUniversalIdentifier,
        fieldMetadataUniversalIdentifier: createdAtUniversalIdentifier,
      });

    const calls = buildDerivedUniversalIdentifierCalls({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      manifests: [
        {
          objects: [{ universalIdentifier: OBJECT_UNIVERSAL_IDENTIFIER }],
          viewFields: [
            {
              universalIdentifier: systemViewFieldUniversalIdentifier,
              viewUniversalIdentifier: indexViewUniversalIdentifier,
              fieldMetadataUniversalIdentifier: createdAtUniversalIdentifier,
            },
          ],
        },
      ],
      helpers: HELPERS,
    });

    expect(calls.get(systemViewFieldUniversalIdentifier)?.helperName).toBe(
      'getSystemViewFieldUniversalIdentifier',
    );
  });

  it('should leave out every family whose helper the app SDK does not export', () => {
    const calls = buildDerivedUniversalIdentifierCalls({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      manifests: [
        { objects: [{ universalIdentifier: OBJECT_UNIVERSAL_IDENTIFIER }] },
      ],
      helpers: { getFieldUniversalIdentifier },
    });

    expect(calls.has(createdAtUniversalIdentifier)).toBe(true);
    expect(calls.has(initialViewUniversalIdentifier)).toBe(false);
    expect(calls.has(indexViewUniversalIdentifier)).toBe(false);
  });
});
