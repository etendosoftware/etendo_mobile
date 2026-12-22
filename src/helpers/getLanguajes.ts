import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  formatLanguageUnderscore,
  languageByDefault,
  supportedLocales
} from "../i18n/config";
import { ILanguage } from "../interfaces";
import Languages from "../ob-api/objects/Languages";
import locale from "../i18n/locale";
import { NativeModules, Platform } from "react-native";

// Language the user chose in Settings. 'auto' follows the device.
export type LanguagePreference = "auto" | "es" | "en";
export const LANGUAGE_PREFERENCE_KEY = "languagePreference";

export const loadLanguagePreference = async (): Promise<LanguagePreference> => {
  const value = await AsyncStorage.getItem(LANGUAGE_PREFERENCE_KEY);
  return value === "es" || value === "en" ? value : "auto";
};

export const saveLanguagePreference = async (value: LanguagePreference) => {
  await AsyncStorage.setItem(LANGUAGE_PREFERENCE_KEY, value);
};

// App language for a preference: Spanish or English as chosen; with 'auto',
// the device language when it is Spanish or English, otherwise English.
export const resolveLanguage = (preference: LanguagePreference): string => {
  if (preference === "es" || preference === "en") {
    return formatLanguageUnderscore(preference, true);
  }
  try {
    return getCurrentLanguage();
  } catch (ignored) {
    return languageByDefault();
  }
};

// Applies the saved preference and returns the language in use ("es-ES"/"en-US").
export const applyLanguagePreference = async (): Promise<string> => {
  const language = resolveLanguage(await loadLanguagePreference());
  await changeLanguage(language);
  return language;
};

// Gets the current device language
export function getCurrentLanguage() {
  const deviceLanguageAbbreviation =
    Platform.OS === "ios"
      ? NativeModules.SettingsManager.settings.AppleLocale ||
      NativeModules.SettingsManager.settings.AppleLanguages[0]
      : NativeModules.I18nManager.localeIdentifier;
  const languageFormattedSupported = formatLanguageUnderscore(
    deviceLanguageAbbreviation.slice(0, 2),
    true
  );
  return languageFormattedSupported;
}

// Get the languages supported by the app: from OBrest and localSupported
export const getLanguages = async () => {
  let etendoLanguages: any[] = [];
  try {
    etendoLanguages = await getServerLanguages();
  } catch (ignored) {}

  const etendoLocalLanguages = etendoLanguages.map((f) => {
    return { id: f.id, value: f.language, label: f.name };
  });

  const languageSelected = await loadLanguage();
  const languageSelectedFormatted = formatLanguageUnderscore(languageSelected);
  const supportedLanguages = getSupportedLanguages();

  const isCurrentInLngList = etendoLanguages?.some(
    (item: any) =>
      item.language === languageSelectedFormatted ||
      item.language === languageSelected
  );

  const languageList =
    etendoLanguages.length === 0 || !isCurrentInLngList
      ? [formatObjectLanguage(languageByDefault())]
      : findIntersection(etendoLocalLanguages, supportedLanguages);

  return {
    list: languageList,
    isCurrentInlist: isCurrentInLngList
  };
};

// Gets the languages supported by the server
export const getServerLanguages = async () => {
  return Languages.getLanguages();
};

// Gets the language stored
export const loadLanguage = async () => {
  return AsyncStorage.getItem("selectedLanguage");
};

// Saves the language selected in localstorage
const saveLanguage = async (selectedLanguage) => {
  await AsyncStorage.setItem("selectedLanguage", selectedLanguage);
};

// Sets the language at start and after logout: the user's preference,
// or the device language.
export const languageDefault = async () => {
  try {
    locale.init();
    return await applyLanguagePreference();
  } catch (error) {
    console.error("Error", error);
  }
};

export const changeLanguage = async (
  input: string,
  setCurrentLanguageCallback?: (lang: string) => void
) => {
  locale.setCurrentLanguage(input);
  languageCurrentInitialize.set(input);
  await saveLanguage(input);
  if (setCurrentLanguageCallback) {
    setCurrentLanguageCallback(input);
  }
};

export const formatObjectLanguage = (language: string): ILanguage => {
  const localLanguage = formatLanguageUnderscore(language, true);
  return {
    id: localLanguage,
    value: formatLanguageUnderscore(language, false),
    label: supportedLocales[localLanguage].name
  };
};

const findIntersection = (
  arr1: ILanguage[],
  arr2: ILanguage[]
): ILanguage[] => {
  const map: { [value: string]: ILanguage } = {};

  for (const lang of arr1) {
    map[lang.value] = lang;
  }

  const intersection: ILanguage[] = arr2.filter(
    (lang) => map[lang.value] !== undefined
  );

  return intersection;
};

export const getSupportedLanguages = () => {
  const localLanguages = Object.keys(supportedLocales);
  return localLanguages.map((localLanguage) => {
    return formatObjectLanguage(localLanguage);
  });
};

let language: string = "";

export const languageCurrentInitialize = {
  get: () => language,
  set: (newLanguage: string) => {
    language = newLanguage;
  }
};
