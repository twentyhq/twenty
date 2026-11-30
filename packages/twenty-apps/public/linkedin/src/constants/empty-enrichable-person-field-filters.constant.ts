import { buildEmptyFieldFilter } from 'src/logic-functions/utils/build-empty-field-filter.util';

export const EMPTY_ENRICHABLE_PERSON_FIELD_FILTERS = {
  jobTitle: buildEmptyFieldFilter((condition) => ({ jobTitle: condition })),
  email: buildEmptyFieldFilter((condition) => ({
    emails: { primaryEmail: condition },
  })),
  phone: buildEmptyFieldFilter((condition) => ({
    phones: { primaryPhoneNumber: condition },
  })),
};
