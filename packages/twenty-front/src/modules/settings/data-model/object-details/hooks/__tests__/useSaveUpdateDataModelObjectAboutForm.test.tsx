import { act, renderHook, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { MemoryRouter } from 'react-router-dom';

import { useUpdateOneObjectMetadataItem } from '@/object-metadata/hooks/useUpdateOneObjectMetadataItem';
import { useSaveUpdateDataModelObjectAboutForm } from '@/settings/data-model/object-details/hooks/useSaveUpdateDataModelObjectAboutForm';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

jest.mock('@/object-metadata/hooks/useUpdateOneObjectMetadataItem', () => ({
  useUpdateOneObjectMetadataItem: jest.fn(),
}));

const updateOneObjectMetadataItem = jest
  .fn()
  .mockResolvedValue({ status: 'failed' });

const objectMetadataItem = getMockObjectMetadataItemOrThrow('company');

const MetadataWrapper = getJestMetadataAndApolloMocksWrapper({
  apolloMocks: [],
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <MemoryRouter>
    <MetadataWrapper>{children}</MetadataWrapper>
  </MemoryRouter>
);

const renderSaveHook = () =>
  renderHook(
    () => {
      const formConfig = useForm<SettingsDataModelObjectAboutFormValues>({
        defaultValues: {
          labelSingular: objectMetadataItem.labelSingular,
          labelPlural: objectMetadataItem.labelPlural,
          nameSingular: objectMetadataItem.nameSingular,
          namePlural: objectMetadataItem.namePlural,
          description: 'A company',
          isLabelSyncedWithName: objectMetadataItem.isLabelSyncedWithName,
        },
      });
      const { handleSave } = useSaveUpdateDataModelObjectAboutForm({
        objectMetadataItem,
        formConfig,
        readonly: false,
      });

      return { formConfig, handleSave };
    },
    { wrapper: Wrapper },
  );

describe('useSaveUpdateDataModelObjectAboutForm', () => {
  beforeEach(() => {
    updateOneObjectMetadataItem.mockClear();
    jest.mocked(useUpdateOneObjectMetadataItem).mockReturnValue({
      updateOneObjectMetadataItem,
      refetchCommandMenuItems: jest.fn(),
      loading: false,
    });
  });

  it('should save only the changed fields when no render happened since the change', async () => {
    const { result } = renderSaveHook();

    await act(async () => {
      const { formConfig, handleSave } = result.current;

      formConfig.setValue('description', 'A customer', { shouldDirty: true });
      await formConfig.handleSubmit(handleSave)();
    });

    expect(updateOneObjectMetadataItem).toHaveBeenCalledWith({
      idToUpdate: objectMetadataItem.id,
      updatePayload: { description: 'A customer' },
    });
  });

  it('should keep a change made while a save is running', async () => {
    const { result } = renderSaveHook();
    let finishSave = (_updateResult: unknown) => {};

    updateOneObjectMetadataItem.mockReturnValueOnce(
      new Promise((resolve) => {
        finishSave = resolve;
      }),
    );

    await act(async () => {
      const { formConfig, handleSave } = result.current;

      formConfig.setValue('description', 'A customer', { shouldDirty: true });
      const save = formConfig.handleSubmit(handleSave)();

      await waitFor(() =>
        expect(updateOneObjectMetadataItem).toHaveBeenCalled(),
      );
      formConfig.setValue('icon', 'IconUser', { shouldDirty: true });
      finishSave({ status: 'successful', response: {} });
      await save;
    });

    const { formConfig } = result.current;

    expect(formConfig.getValues('icon')).toBe('IconUser');
    expect(formConfig.getFieldState('icon').isDirty).toBe(true);
    expect(formConfig.getFieldState('description').isDirty).toBe(false);
  });

  it('should save nothing when no field changed', async () => {
    const { result } = renderSaveHook();

    await act(async () => {
      const { formConfig, handleSave } = result.current;

      await formConfig.handleSubmit(handleSave)();
    });

    expect(updateOneObjectMetadataItem).not.toHaveBeenCalled();
  });
});
