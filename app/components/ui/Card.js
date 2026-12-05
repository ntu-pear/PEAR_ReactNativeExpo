import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { palette, type, radius, shadow } from 'app/config/theme';

// White card, radius 20, 1px border + light shadow.
// `strong` = login/reset/edit card: radius 28, strong shadow, no border.
function Card({ children, strong = false, style, testID }) {
  return (
    <View
      style={[styles.card, strong ? styles.strong : null, style]}
      testID={testID}
    >
      {children}
    </View>
  );
}

// Label / value row used in About sections ("Not available" / "–" muted).
export function InfoRow({ label, value, children, last = false, testID }) {
  const empty =
    value === null ||
    value === undefined ||
    value === '' ||
    value === 'Not available' ||
    value === '-' ||
    value === '–';
  return (
    <View style={[styles.row, last ? null : styles.rowDivider]} testID={testID}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowValueWrap}>
        {children || (
          <Text style={[styles.rowValue, empty ? styles.rowValueMuted : null]}>
            {empty
              ? value === '-' || value === '–'
                ? '–'
                : 'Not available'
              : value}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: palette.border,
    ...shadow.card,
  },
  strong: {
    borderRadius: radius.formCard,
    borderWidth: 0,
    ...shadow.strong,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingVertical: 12,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: palette.divider },
  rowLabel: { ...type.body, color: palette.text3, flex: 1, paddingRight: 16 },
  rowValueWrap: { flex: 1.4, alignItems: 'flex-end' },
  rowValue: { ...type.bodySemibold, color: palette.text, textAlign: 'right' },
  rowValueMuted: { fontFamily: type.body.fontFamily, color: palette.muted },
});

export default Card;
