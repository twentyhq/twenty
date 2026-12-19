import { faker } from '@faker-js/faker';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { getMockCreateObjectInput } from 'test/integration/metadata/suites/object-metadata/utils/generate-mock-create-object-metadata-input';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { findViewGroups } from 'test/integration/metadata/suites/view-group/utils/find-view-groups.util';
import { createOneView } from 'test/integration/metadata/suites/view/utils/create-one-view.util';
import {
  type FieldMetadataComplexOption,
  type FieldMetadataDefaultOption,
  FieldMetadataType,
  ViewType,
} from 'twenty-shared/types';

type Option = FieldMetadataDefaultOption | FieldMetadataComplexOption;

const generateOption = (index: number): Option => ({
  label: `Option ${index}`,
  value: `OPTION_${index}`,
  color: 'green',
  position: index,
});

const generateOptions = (length: number) =>
  Array.from({ length }, (_value, index) => generateOption(index));

const fakeOptionUpdate = ({ value, label, ...option }: Option) => ({
  ...option,
  value: `${value}_UPDATED`,
  label: `${label} updated`,
});

describe('update-one-field-metadata-view-groups-side-effect-v2', () => {
  let objectMetadataIdToDelete: string;

  const createObjectWithSelectFieldAndView = async (
    initialOptions: Option[],
  ) => {
    const singular = 'sideEffect';
    const plural = 'sideEffects';

    const {
      data: { createOneObject },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: getMockCreateObjectInput({
        labelSingular: singular,
        labelPlural: plural,
        nameSingular: singular,
        namePlural: plural,
        isLabelSyncedWithName: false,
      }),
    });

    objectMetadataIdToDelete = createOneObject.id;

    const {
      data: { createOneField },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        objectMetadataId: createOneObject.id,
        type: FieldMetadataType.SELECT,
        name: 'statusField',
        label: 'Status Field',
        isLabelSyncedWithName: true,
        options: initialOptions,
      },
      gqlFields: 'id options',
    });

    const {
      data: { createView: view },
    } = await createOneView({
      input: {
        id: faker.string.uuid(),
        icon: 'IconTable',
        name: 'Test View',
        objectMetadataId: createOneObject.id,
        mainGroupByFieldMetadataId: createOneField.id,
        type: ViewType.TABLE,
      },
      expectToFail: false,
      gqlFields: 'id',
    });

    return {
      objectMetadataId: createOneObject.id,
      fieldMetadataId: createOneField.id,
      fieldOptions: createOneField.options ?? [],
      viewId: view.id,
    };
  };

  afterEach(async () => {
    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: objectMetadataIdToDelete,
        updatePayload: {
          isActive: false,
        },
      },
    });
    await deleteOneObjectMetadata({
      expectToFail: false,
      input: { idToDelete: objectMetadataIdToDelete },
    });
  });

  describe('SELECT field type', () => {
    it('deleted and adds view groups when options are deleted and added', async () => {
      const initialOptions = generateOptions(3);
      const { fieldMetadataId, viewId } =
        await createObjectWithSelectFieldAndView(initialOptions);

      const {
        data: { getViewGroups: initialViewGroups },
      } = await findViewGroups({
        viewId,
        gqlFields: 'id fieldValue',
        expectToFail: false,
      });

      expect(initialViewGroups.length).toBe(4);
      const initialFieldValues = [...initialViewGroups]
        .map((vg) => vg.fieldValue)
        .sort();
      const expectedFieldValues = [
        ...initialOptions.map((opt) => opt.value),
        '',
      ].sort();

      expect(initialFieldValues).toEqual(expectedFieldValues);

      await updateOneFieldMetadata({
        input: {
          idToUpdate: fieldMetadataId,
          updatePayload: {
            options: [
              {
                color: 'blue',
                label: 'New option label',
                position: 42,
                value: 'NEW_OPTION_VALUE',
              },
            ],
          },
        },
        gqlFields: 'id options',
        expectToFail: false,
      });

      const {
        data: { getViewGroups: updatedViewGroups },
      } = await findViewGroups({
        viewId,
        gqlFields: 'id fieldValue viewId',
        expectToFail: false,
      });

      expect(updatedViewGroups.length).toBe(2);
      const updatedFieldValues = updatedViewGroups
        .map((vg) => vg.fieldValue)
        .sort();
      const expectedUpdatedFieldValues = ['', 'NEW_OPTION_VALUE'].sort();

      expect(updatedFieldValues).toEqual(expectedUpdatedFieldValues);
    });
    it('updates specific view groups when some options are updated', async () => {
      const initialOptions = generateOptions(3);
      const { fieldMetadataId, fieldOptions, viewId } =
        await createObjectWithSelectFieldAndView(initialOptions);

      const updatedOptions = fieldOptions.map((opt) => fakeOptionUpdate(opt));

      await updateOneFieldMetadata({
        input: {
          idToUpdate: fieldMetadataId,
          updatePayload: {
            options: updatedOptions,
          },
        },
        gqlFields: 'id options',
        expectToFail: false,
      });

      const {
        data: { getViewGroups: updatedViewGroups },
      } = await findViewGroups({
        viewId,
        gqlFields: 'id fieldValue',
        expectToFail: false,
      });

      expect(updatedViewGroups.length).toBe(4);
      const updatedFieldValues = updatedViewGroups
        .map((vg) => vg.fieldValue)
        .sort();
      const expectedUpdatedFieldValues = [
        ...updatedOptions.map((opt) => opt.value),
        '',
      ].sort();

      expect(updatedFieldValues).toEqual(expectedUpdatedFieldValues);
    });

    it('deletes specific view groups when some of all options are removed', async () => {
      const initialOptions = generateOptions(5);
      const { fieldMetadataId, fieldOptions, viewId } =
        await createObjectWithSelectFieldAndView(initialOptions);

      const updatedOptions = fieldOptions.slice(2);

      await updateOneFieldMetadata({
        input: {
          idToUpdate: fieldMetadataId,
          updatePayload: {
            options: updatedOptions,
          },
        },
        gqlFields: 'id options',
        expectToFail: false,
      });

      const {
        data: { getViewGroups: updatedViewGroups },
      } = await findViewGroups({
        viewId,
        gqlFields: 'id fieldValue',
        expectToFail: false,
      });

      expect(updatedViewGroups.length).toBe(4);
      const remainingFieldValues = updatedViewGroups
        .map((vg) => vg.fieldValue)
        .sort();
      const expectedRemainingFieldValues = [
        ...updatedOptions.map((opt) => opt.value),
        '',
      ].sort();

      expect(remainingFieldValues).toEqual(expectedRemainingFieldValues);
    });

    it('preserves view groups when no options are changed', async () => {
      const initialOptions = generateOptions(3);
      const { fieldMetadataId, fieldOptions, viewId } =
        await createObjectWithSelectFieldAndView(initialOptions);

      await updateOneFieldMetadata({
        input: {
          idToUpdate: fieldMetadataId,
          updatePayload: {
            options: fieldOptions,
          },
        },
        gqlFields: 'id options',
        expectToFail: false,
      });

      const {
        data: { getViewGroups: updatedViewGroups },
      } = await findViewGroups({
        viewId,
        gqlFields: 'id fieldValue',
        expectToFail: false,
      });

      expect(updatedViewGroups.length).toBe(4);
      const actualFieldValues = updatedViewGroups
        .map((vg) => vg.fieldValue)
        .sort();
      const expectedFieldValues = [
        ...initialOptions.map((opt) => opt.value),
        '',
      ].sort();

      expect(actualFieldValues).toEqual(expectedFieldValues);
    });

    it('adds new view groups when new options are added', async () => {
      const initialOptions = generateOptions(3);
      const { fieldMetadataId, fieldOptions, viewId } =
        await createObjectWithSelectFieldAndView(initialOptions);

      const newOptions = generateOptions(6).slice(3);
      const updatedOptions = [...fieldOptions, ...newOptions];

      await updateOneFieldMetadata({
        input: {
          idToUpdate: fieldMetadataId,
          updatePayload: {
            options: updatedOptions,
          },
        },
        gqlFields: 'id options',
        expectToFail: false,
      });

      const {
        data: { getViewGroups: updatedViewGroups },
      } = await findViewGroups({
        viewId,
        gqlFields: 'id fieldValue',
        expectToFail: false,
      });

      expect(updatedViewGroups.length).toBe(7);
      const actualFieldValues = updatedViewGroups
        .map((vg) => vg.fieldValue)
        .sort();
      const expectedFieldValues = [
        ...updatedOptions.map((opt) => opt.value),
        '',
      ].sort();

      expect(actualFieldValues).toEqual(expectedFieldValues);
    });

    it('follows two options swapping their values', async () => {
      const { fieldMetadataId, fieldOptions, viewId } =
        await createObjectWithSelectFieldAndView(generateOptions(2));
      const findGroupValueById = async () => {
        const {
          data: { getViewGroups },
        } = await findViewGroups({
          viewId,
          gqlFields: 'id fieldValue',
          expectToFail: false,
        });

        return Object.fromEntries(
          getViewGroups.map(({ id, fieldValue }) => [id, fieldValue]),
        );
      };
      const swappedValues: Record<string, string> = {
        OPTION_0: 'OPTION_1',
        OPTION_1: 'OPTION_0',
      };
      const groupValueByIdBeforeSwap = await findGroupValueById();

      const { errors } = await updateOneFieldMetadata({
        expectToFail: false,
        input: {
          idToUpdate: fieldMetadataId,
          updatePayload: {
            options: fieldOptions.map((option) => ({
              ...option,
              value: swappedValues[option.value],
            })),
          },
        },
        gqlFields: 'id options',
      });

      expect(errors).toBeUndefined();
      expect(await findGroupValueById()).toEqual(
        Object.fromEntries(
          Object.entries(groupValueByIdBeforeSwap).map(([id, fieldValue]) => [
            id,
            swappedValues[fieldValue] ?? fieldValue,
          ]),
        ),
      );
    });

    it('removes the view group of a deactivated option, on new views too, and restores it on reactivation', async () => {
      const { objectMetadataId, fieldMetadataId, fieldOptions, viewId } =
        await createObjectWithSelectFieldAndView(generateOptions(3));
      const findGroupValues = async (groupedViewId: string) => {
        const {
          data: { getViewGroups },
        } = await findViewGroups({
          viewId: groupedViewId,
          gqlFields: 'id fieldValue',
          expectToFail: false,
        });

        return getViewGroups.map((viewGroup) => viewGroup.fieldValue).sort();
      };
      const updateOptions = (options: Option[]) =>
        updateOneFieldMetadata({
          expectToFail: false,
          input: { idToUpdate: fieldMetadataId, updatePayload: { options } },
          gqlFields: 'id options',
        });

      await updateOptions(
        fieldOptions.map((option) =>
          option.value === 'OPTION_1' ? { ...option, isActive: false } : option,
        ),
      );

      expect(await findGroupValues(viewId)).toEqual([
        '',
        'OPTION_0',
        'OPTION_2',
      ]);

      const {
        data: { createView: secondView },
      } = await createOneView({
        input: {
          id: faker.string.uuid(),
          icon: 'IconTable',
          name: 'Second Test View',
          objectMetadataId,
          mainGroupByFieldMetadataId: fieldMetadataId,
          type: ViewType.TABLE,
        },
        expectToFail: false,
        gqlFields: 'id',
      });

      expect(await findGroupValues(secondView.id)).toEqual([
        '',
        'OPTION_0',
        'OPTION_2',
      ]);

      await updateOptions(fieldOptions);

      expect(await findGroupValues(viewId)).toEqual([
        '',
        'OPTION_0',
        'OPTION_1',
        'OPTION_2',
      ]);
      expect(await findGroupValues(secondView.id)).toEqual([
        '',
        'OPTION_0',
        'OPTION_1',
        'OPTION_2',
      ]);
    });
  });
});
