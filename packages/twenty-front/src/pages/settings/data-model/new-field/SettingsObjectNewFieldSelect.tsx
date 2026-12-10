import { Navigate, useParams } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { FieldMetadataType } from '~/generated-metadata/graphql';

export const SettingsObjectNewFieldSelect = () => {
  const { objectNamePlural = '' } = useParams();

  return (
    <Navigate
      to={getSettingsPath(
        SettingsPath.ObjectNewFieldConfigure,
        { objectNamePlural },
        { fieldType: FieldMetadataType.TEXT },
      )}
      replace
    />
  );
};
