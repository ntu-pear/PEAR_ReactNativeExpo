import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { palette, type, layout } from 'app/config/theme';

// Top bar: 64 high, white, bottom border. Back arrow (when onBack is given) and
// title (19 Medium) on the left; optional right content (e.g. feedback icon).
function TopBar({ title, onBack, right, testID }) {
  return (
    <View style={styles.bar} testID={testID}>
      <View style={styles.left}>
        {onBack ? (
          <TouchableOpacity
            onPress={onBack}
            style={styles.back}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            testID={testID ? `${testID}_back` : undefined}
          >
            <MaterialIcons name="arrow-back" size={24} color={palette.text} />
          </TouchableOpacity>
        ) : null}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

// Feedback icon (dark speech bubble with "!") shown on Patient Schedules and Config.
export function FeedbackIcon({ onPress, testID }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress}
      style={styles.iconButton}
      accessibilityLabel="Feedback"
      testID={testID}
    >
      <MaterialIcons name="feedback" size={26} color={palette.text2} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: layout.topBarHeight,
    backgroundColor: palette.surface,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  left: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  back: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  title: { ...type.appBar, color: palette.text, marginLeft: 12, flexShrink: 1 },
  right: { flexDirection: 'row', alignItems: 'center' },
  iconButton: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default TopBar;
