import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { palette, type, radius } from 'app/config/theme';

// Yes = primaryTint2 + primaryText; No = dangerTint + danger.
// value accepts true/false, 1/0, 'Yes'/'No', 'Y'/'N'.
export const toYesNo = (value) => {
  if (value === true || value === 1) return 'Yes';
  if (value === false || value === 0) return 'No';
  const s = String(value == null ? '' : value)
    .trim()
    .toLowerCase();
  if (['yes', 'y', 'true', '1'].includes(s)) return 'Yes';
  if (['no', 'n', 'false', '0'].includes(s)) return 'No';
  return null;
};

// Generic tinted badge (Due, Missed, In progress ...)
export function Badge({ label, bg, fg, style, textStyle }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }, style]}>
      <Text style={[styles.text, { color: fg }, textStyle]}>{label}</Text>
    </View>
  );
}

function YesNoPill({ value, style }) {
  const yn = toYesNo(value);
  if (!yn) return null;
  const yes = yn === 'Yes';
  return (
    <Badge
      label={yn}
      bg={yes ? palette.primaryTint2 : palette.dangerTint}
      fg={yes ? palette.primaryText : palette.danger}
      style={style}
    />
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: radius.chip,
    paddingHorizontal: 12,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  text: { ...type.smallSemibold },
});

export default YesNoPill;
