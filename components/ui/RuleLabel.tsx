import React from 'react';
import { type ViewStyle } from 'react-native';
import { SectionHeader } from '../kit/SectionHeader';

interface Props {
  children: string;
  /** Kept for callers; section headings are one color. */
  color?: string;
  style?: ViewStyle;
}

/** A section break: the section's name as a bold heading on the left. */
export function RuleLabel({ children, style }: Props) {
  return <SectionHeader title={children} style={style} />;
}
