import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useFileObjectUrl = (file: File | undefined) => {
  const [objectUrl, setObjectUrl] = useState<string>();

  useEffect(() => {
    if (!isDefined(file)) {
      setObjectUrl(undefined);

      return;
    }

    const fileObjectUrl = URL.createObjectURL(file);

    setObjectUrl(fileObjectUrl);

    return () => URL.revokeObjectURL(fileObjectUrl);
  }, [file]);

  return objectUrl;
};
