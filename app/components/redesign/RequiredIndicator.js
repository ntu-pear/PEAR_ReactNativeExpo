// Libs
import { Platform, StyleSheet, View, Text } from 'react-native';

// Configurations
import { palette } from 'app/config/theme';

function RequiredIndicator() {
  return <Text style={styles.RequiredIndicator}> *</Text>;
}

const styles = StyleSheet.create({
  RequiredIndicator: {
    color: palette.now,
    fontSize: 14,
  },
});

export default RequiredIndicator;
