import React from 'react';
import { StyleSheet } from 'react-native';
import { Button, Text } from 'native-base';
import { MaterialIcons } from '@expo/vector-icons';
import colors from 'app/config/redesign/colors';
import { palette, type, radius, layout } from 'app/config/theme';

// Redesign: radius 12, 52 high, UPPERCASE Inter Bold. Teal (color="green")
// buttons get the 2px primaryEdge bottom edge.
const EDGES = {
  green: palette.primaryEdge,
};

function AppButton({
  title,
  onPress,
  color,
  isDisabled = false,
  disabled = false,
  testID,
  style,
  textStyle,
  icon, // optional MaterialIcons name shown before the title (e.g. "edit")
}) {
  const edge = EDGES[color];
  // replacement of TouchableOpacity with Button to enable isDisabled property - Russell
  return (
    <Button
      style={[
        styles.button,
        { backgroundColor: colors[color] || palette.muted },
        edge ? { borderBottomWidth: 2, borderBottomColor: edge } : null,
        style,
      ]}
      isDisabled={isDisabled || disabled}
      onPress={onPress}
      testID={testID}
      leftIcon={
        icon ? (
          <MaterialIcons name={icon} size={18} color={palette.white} />
        ) : undefined
      }
    >
      <Text style={[styles.text, textStyle]}>{title}</Text>
    </Button>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: palette.muted,
    borderRadius: radius.button,
    minHeight: layout.buttonHeight,
    marginVertical: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  text: {
    ...type.button,
    color: palette.white,
    textTransform: 'uppercase',
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
    flexShrink: 1,
  },
});

export default AppButton;
