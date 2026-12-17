import en from './en';
import es from './es';
import zh from './zh';
import tl from './tl';
import vi from './vi';

export const DEFAULT_LANGUAGE = 'EN';

export const SUPPORTED_LANGUAGES = [
  {
    code: 'EN',
    htmlLang: 'en-US',
    englishName: 'English (US)',
    nativeName: 'English (US)',
    label: 'Default • US English',
    shortBadge: 'EN',
  },
  {
    code: 'ES',
    htmlLang: 'es',
    englishName: 'Spanish',
    nativeName: 'Español',
    label: 'Español • Spanish',
    shortBadge: 'ES',
  },
  {
    code: 'ZH',
    htmlLang: 'zh-Hans',
    englishName: 'Mandarin',
    nativeName: '中文',
    label: '中文 • Mandarin',
    shortBadge: 'ZH',
  },
  {
    code: 'TL',
    htmlLang: 'tl',
    englishName: 'Tagalog',
    nativeName: 'Tagalog',
    label: 'Tagalog • Filipino',
    shortBadge: 'TL',
  },
  {
    code: 'VI',
    htmlLang: 'vi',
    englishName: 'Vietnamese',
    nativeName: 'Tiếng Việt',
    label: 'Tiếng Việt • Vietnamese',
    shortBadge: 'VI',
  },
];

export const locales = {
  EN: en,
  ES: es,
  ZH: zh,
  TL: tl,
  VI: vi,
};
