// Host locales such as pseudo-locales are not always valid BCP 47 tags
export const getIntlLocale = (locale: string): string | undefined => {
  try {
    return Intl.getCanonicalLocales(locale)[0];
  } catch (error) {
    if (error instanceof RangeError) {
      return undefined;
    }

    throw error;
  }
};
