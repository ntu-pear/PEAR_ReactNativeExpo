import React from 'react';
import {
  TouchableOpacity,
  Text,
  View,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { palette, type, radius, layout } from 'app/config/theme';

// variant:
//  primary   solid teal + 2px bottom edge (LOGIN, RESET, SAVE, EDIT, Generate)
//  secondary white with grey border (Reset, Cancel in dialogs)
//  cancel    white with red outline (CANCEL on edit screens)
//  warning   solid amber (Continue on caregiver warning)
//  outline   white with teal outline (sort chips, Favourite)
const VARIANTS = {
  primary: {
    bg: palette.primary,
    fg: palette.white,
    border: palette.primary,
    edge: palette.primaryEdge,
  },
  strong: {
    bg: palette.primaryStrong,
    fg: palette.white,
    border: palette.primaryStrong,
    edge: palette.primaryEdge,
  },
  secondary: {
    bg: palette.surface,
    fg: palette.text,
    border: palette.borderField,
  },
  cancel: {
    bg: palette.surface,
    fg: palette.cancelText,
    border: palette.cancelBorder,
  },
  warning: { bg: palette.warning, fg: palette.white, border: palette.warning },
  outline: {
    bg: palette.surface,
    fg: palette.primaryStrong,
    border: palette.primaryStrong,
  },
};

function PrimaryButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  uppercase = false,
  disabled = false,
  loading = false,
  fullWidth = false,
  rounded = false,
  height = layout.buttonHeight,
  style,
  textStyle,
  testID,
}) {
  const v = VARIANTS[variant] || VARIANTS.primary;
  const isDisabled = disabled || loading;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      testID={testID}
      style={[
        styles.base,
        {
          backgroundColor: v.bg,
          borderColor: v.border,
          minHeight: Math.max(height, layout.touchTarget),
          borderRadius: rounded ? radius.pill : radius.button,
        },
        v.edge ? { borderBottomWidth: 3, borderBottomColor: v.edge } : null,
        fullWidth ? styles.fullWidth : null,
        isDisabled ? styles.disabled : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <MaterialIcons
              name={icon}
              size={18}
              color={v.fg}
              style={styles.icon}
            />
          ) : null}
          <Text
            style={[
              styles.text,
              { color: v.fg },
              uppercase ? styles.upper : null,
              textStyle,
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center' },
  icon: { marginRight: 8 },
  text: { ...type.button },
  upper: { textTransform: 'uppercase' },
  disabled: { opacity: 0.5 },
});

export default PrimaryButton;
