import { describe, expect, it } from 'vitest';

import { type ViewCardField } from 'src/front-components/types/view-card-field.type';
import { buildViewCardColumns } from 'src/front-components/utils/build-view-card-columns.util';

const buildField = (id: string): ViewCardField => ({
  id,
  name: id,
  label: id,
  type: 'TEXT',
  options: [],
  settings: undefined,
  relationType: undefined,
  relationTarget: undefined,
});

describe('buildViewCardColumns', () => {
  it('puts the label identifier first, then the visible fields by position', () => {
    const columns = buildViewCardColumns({
      fields: ['name', 'city', 'employees', 'hidden'].map(buildField),
      labelIdentifierFieldMetadataId: 'name',
      viewFields: [
        {
          fieldMetadataId: 'employees',
          isVisible: true,
          position: 2,
          size: 150,
        },
        { fieldMetadataId: 'name', isVisible: true, position: 0, size: 180 },
        { fieldMetadataId: 'hidden', isVisible: false, position: 3, size: 150 },
        { fieldMetadataId: 'city', isVisible: true, position: 1, size: 40 },
      ],
    });

    expect(
      columns.map(({ field, width, isLabelIdentifier }) => ({
        id: field.id,
        width,
        isLabelIdentifier,
      })),
    ).toEqual([
      { id: 'name', width: 180, isLabelIdentifier: true },
      { id: 'city', width: 104, isLabelIdentifier: false },
      { id: 'employees', width: 150, isLabelIdentifier: false },
    ]);
  });

  it('keeps the label identifier even when the view hides it', () => {
    const columns = buildViewCardColumns({
      fields: ['name', 'city'].map(buildField),
      labelIdentifierFieldMetadataId: 'name',
      viewFields: [
        { fieldMetadataId: 'city', isVisible: true, position: 0, size: 150 },
      ],
    });

    expect(columns.map(({ field }) => field.id)).toEqual(['name', 'city']);
  });

  it('skips view fields whose field the reader cannot see', () => {
    const columns = buildViewCardColumns({
      fields: ['name'].map(buildField),
      labelIdentifierFieldMetadataId: 'name',
      viewFields: [
        { fieldMetadataId: 'salary', isVisible: true, position: 0, size: 150 },
      ],
    });

    expect(columns.map(({ field }) => field.id)).toEqual(['name']);
  });
});
