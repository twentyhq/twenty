export const getEmptyRecordFilterChipInput = (inputId: string) => {
  const input = document.getElementById(inputId);

  return input instanceof HTMLInputElement && input.value === '' ? input : null;
};
