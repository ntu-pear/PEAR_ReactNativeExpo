import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { FormControl } from 'native-base';
import { MaterialIcons } from '@expo/vector-icons';
import { palette, fonts } from 'app/config/theme';

// Redesigned screens' error message: same behaviour as
// app/components/ErrorMessage, with larger text.
function ErrorMessage({ message, visible = true, testID = '' }) {
  if (!visible) {
    return null;
  }

  return (
    <FormControl testID={testID} isInvalid style={styles.container}>
      <FormControl.ErrorMessage
        leftIcon={
          message ? (
            <MaterialIcons name="warning" color={palette.now} size={20} />
          ) : null
        }
      >
        <Text testID={testID} style={styles.text}>
          {message}
        </Text>
      </FormControl.ErrorMessage>
    </FormControl>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 6, marginBottom: 8 },
  text: {
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 22,
    color: palette.now,
  },
});

export default ErrorMessage;
