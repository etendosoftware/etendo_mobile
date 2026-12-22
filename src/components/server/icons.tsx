import React from 'react';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { PRIMARY_100 } from '../../styles/colors';

interface IconProps {
  size?: number;
  color?: string;
}

const stroke = (color: string) => ({
  stroke: color,
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none',
});

export const ChevronDownIcon = ({ size = 20, color = PRIMARY_100 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 9l6 6 6-6" {...stroke(color)} />
  </Svg>
);

export const ChevronRightIcon = ({ size = 20, color = PRIMARY_100 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M9 6l6 6-6 6" {...stroke(color)} />
  </Svg>
);

export const BackIcon = ({ size = 20, color = PRIMARY_100 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M15 6l-6 6 6 6" {...stroke(color)} />
  </Svg>
);

export const CloseIcon = ({ size = 22, color = PRIMARY_100 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 6l12 12M18 6L6 18" {...stroke(color)} />
  </Svg>
);

export const EditIcon = ({ size = 20, color = PRIMARY_100 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 20h4L19 9l-4-4L4 16z" {...stroke(color)} />
  </Svg>
);

export const PlusIcon = ({ size = 18, color = PRIMARY_100 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 5v14M5 12h14" {...stroke(color)} />
  </Svg>
);

export const AlertIcon = ({ size = 18, color = PRIMARY_100 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 3l10 18H2z" {...stroke(color)} />
    <Path d="M12 10v5M12 18h.01" {...stroke(color)} />
  </Svg>
);

export const CheckCircleIcon = ({ size = 18, color = PRIMARY_100 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={12} r={9} {...stroke(color)} />
    <Path d="M8 12l3 3 5-6" {...stroke(color)} />
  </Svg>
);

export const TrashIcon = ({ size = 18, color = PRIMARY_100 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" {...stroke(color)} />
  </Svg>
);

export const ServerIcon = ({ size = 20, color = PRIMARY_100 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={3} y={4} width={18} height={7} rx={2} {...stroke(color)} />
    <Rect x={3} y={13} width={18} height={7} rx={2} {...stroke(color)} />
    <Path d="M7 7.5h.01M7 16.5h.01" {...stroke(color)} />
  </Svg>
);

export const AppIcon = ({ size = 22, color = PRIMARY_100 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={4} y={4} width={7} height={7} rx={1.5} {...stroke(color)} />
    <Rect x={13} y={4} width={7} height={7} rx={1.5} {...stroke(color)} />
    <Rect x={4} y={13} width={7} height={7} rx={1.5} {...stroke(color)} />
    <Rect x={13} y={13} width={7} height={7} rx={1.5} {...stroke(color)} />
  </Svg>
);

export const EyeIcon = ({ size = 20, color = PRIMARY_100, off = false }: IconProps & { off?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" {...stroke(color)} />
    <Circle cx={12} cy={12} r={3} {...stroke(color)} />
    {off ? <Path d="M4 4l16 16" {...stroke(color)} /> : null}
  </Svg>
);
