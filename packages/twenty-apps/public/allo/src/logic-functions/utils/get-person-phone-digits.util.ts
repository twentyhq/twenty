import {
  getPersonPhones,
  type PersonPhones,
} from 'src/logic-functions/utils/get-person-phones.util';

export const getPersonPhoneDigits = (person: PersonPhones): string[] =>
  getPersonPhones(person).map(({ digits }) => digits);
