export const readEmailBody = (item: Office.MessageRead): Promise<string> =>
  new Promise((resolve) => {
    item.body.getAsync(Office.CoercionType.Text, (result) => {
      resolve(
        result.status === Office.AsyncResultStatus.Succeeded
          ? result.value
          : '',
      );
    });
  });
