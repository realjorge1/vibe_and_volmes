import React from 'react';
import { type ViewStyle } from 'react-native';
import { SectionHeader } from '../kit/SectionHeader';

interface Props {
  children: string;
  /** Small count or note on the right. */
  meta?: string;
  /** Kept for callers; section titles are plain white. */
  accent?: string;
  style?: ViewStyle;
}

/** A section heading with an optional right-hand note. */
export function SectionTitle({ children, meta, style }: Props) {
  return <SectionHeader title={children} meta={meta} style={style} />;
}
