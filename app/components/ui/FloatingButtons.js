import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { palette, layout, shadow } from 'app/config/theme';

// Bottom-right stack: grey scroll-to-top (46) above the teal home button (56).
// Optional grey refresh button on top: used where pull-to-refresh was removed
// because testers triggered it by accident while scrolling (SP(m) 17.01).
function FloatingButtons({ onTop, onHome, onRefresh, testID = 'floating' }) {
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {onRefresh ? (
        <TouchableOpacity
          style={[styles.small, shadow.floating]}
          onPress={onRefresh}
          accessibilityRole="button"
          accessibilityLabel="Refresh"
          testID={`${testID}_refresh`}
        >
          <MaterialIcons name="refresh" size={26} color={palette.white} />
        </TouchableOpacity>
      ) : null}
      {onTop ? (
        <TouchableOpacity
          style={[styles.small, shadow.floating]}
          onPress={onTop}
          accessibilityRole="button"
          accessibilityLabel="Scroll to top"
          testID={`${testID}_top`}
        >
          <MaterialIcons
            name="keyboard-arrow-up"
            size={28}
            color={palette.white}
          />
        </TouchableOpacity>
      ) : null}
      {onHome ? (
        <TouchableOpacity
          style={[styles.large, shadow.floating]}
          onPress={onHome}
          accessibilityRole="button"
          accessibilityLabel="Go to today"
          testID={`${testID}_home`}
        >
          <MaterialIcons name="home" size={26} color={palette.white} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    alignItems: 'center',
  },
  small: {
    width: layout.fabSmall,
    height: layout.fabSmall,
    borderRadius: layout.fabSmall / 2,
    backgroundColor: palette.fabGrey,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  large: {
    width: layout.fabLarge,
    height: layout.fabLarge,
    borderRadius: layout.fabLarge / 2,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default FloatingButtons;
