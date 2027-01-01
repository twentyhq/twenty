import { getSystemViewFieldUniversalIdentifier } from '@/application/deterministic-identifier/get-system-view-field-universal-identifier.util';
import { getInitialViewFieldUniversalIdentifier } from '@/application/deterministic-identifier/get-initial-view-field-universal-identifier.util';

const APP = '11111111-1111-4111-8111-111111111111';
const VIEW = '44444444-4444-4444-8444-444444444444';
const FIELD = '33333333-3333-4333-8333-333333333333';

describe('getSystemViewFieldUniversalIdentifier', () => {
  it('derives a deterministic id from the field it displays within its view', () => {
    expect(
      getSystemViewFieldUniversalIdentifier({
        fieldMetadataApplicationUniversalIdentifier: APP,
        viewUniversalIdentifier: VIEW,
        fieldMetadataUniversalIdentifier: FIELD,
      }),
    ).toBe('fe533473-ef93-5ed9-b709-b344aa94fb8d');
  });

  it('derives the same id as getInitialViewFieldUniversalIdentifier', () => {
    expect(
      getSystemViewFieldUniversalIdentifier({
        fieldMetadataApplicationUniversalIdentifier: APP,
        viewUniversalIdentifier: VIEW,
        fieldMetadataUniversalIdentifier: FIELD,
      }),
    ).toBe(
      getInitialViewFieldUniversalIdentifier({
        applicationUniversalIdentifier: APP,
        viewUniversalIdentifier: VIEW,
        fieldMetadataUniversalIdentifier: FIELD,
      }),
    );
  });
});
