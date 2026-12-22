import { ServerType } from '../../servers/types';

// Colors of the 2027 login/home design (Etendo navy + yellow).
export const C = {
  navy: '#202452',
  navyDark: '#15172e',
  text: '#202452',
  textSoft: '#4b4e6d',
  textMuted: '#5f6175',
  label: '#6e7086',
  border: '#dfe1ec',
  borderInput: '#d5d7e6',
  lavender: '#dddff5',
  lavenderSoft: '#e3e5f5',
  selectedBg: '#f3f4fa',
  page: '#f3f4fa',
  white: '#ffffff',
  yellow: '#FAD614',
  disabled: '#a5a7c0',
  radioOff: '#9a9cb4',
  danger: '#a1281c',
  dangerDark: '#7a1d14',
  dangerBg: '#fdecea',
  okBg: '#eaf7ef',
  okText: '#1d4d33',
  testBg: '#ffe2b8',
  testText: '#6b3a00',
  overlay: 'rgba(21,23,46,0.45)',
};

export interface TypeStyle {
  tagKey: string;
  labelKey: string;
  bg: string;
  color: string;
  // Variant for the dark top bar of the home
  barBg: string;
  barColor: string;
}

export const SERVER_TYPE_STYLES: Record<ServerType, TypeStyle> = {
  pro: {
    tagKey: 'Server:TagPro',
    labelKey: 'Server:TypePro',
    bg: C.navy,
    color: C.white,
    barBg: 'rgba(255,255,255,0.18)',
    barColor: C.white,
  },
  test: {
    tagKey: 'Server:TagTest',
    labelKey: 'Server:TypeTest',
    bg: C.testBg,
    color: C.testText,
    barBg: C.testBg,
    barColor: C.testText,
  },
  dev: {
    tagKey: 'Server:TagDev',
    labelKey: 'Server:TypeDev',
    bg: C.lavenderSoft,
    color: C.navy,
    barBg: C.lavenderSoft,
    barColor: C.navy,
  },
  demo: {
    tagKey: 'Server:TagDemo',
    labelKey: 'Server:TypeDemo',
    bg: C.lavenderSoft,
    color: C.navy,
    barBg: C.lavenderSoft,
    barColor: C.navy,
  },
};

export const typeStyle = (type?: ServerType | null): TypeStyle =>
  SERVER_TYPE_STYLES[type || 'pro'] || SERVER_TYPE_STYLES.pro;

// Server types that show the "data is not real" warning.
export const isTestLike = (type?: ServerType | null) => type === 'test';
