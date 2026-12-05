import React, { useState } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { avatarColorFor, initialsFor, fonts } from 'app/config/theme';

// Photo when available, otherwise initials on a pastel circle.
function Avatar({ name, uri, size = 48, style, testID }) {
  const [failed, setFailed] = useState(false);
  const colors = avatarColorFor(name);
  const dim = { width: size, height: size, borderRadius: size / 2 };
  if (uri && !failed) {
    return (
      <Image
        source={{ uri }}
        style={[dim, style]}
        onError={() => setFailed(true)}
        testID={testID}
      />
    );
  }
  return (
    <View
      style={[styles.circle, dim, { backgroundColor: colors.bg }, style]}
      testID={testID}
    >
      <Text
        style={{
          fontFamily: fonts.bold,
          fontSize: Math.round(size * 0.34),
          color: colors.text,
        }}
      >
        {initialsFor(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
});

export default Avatar;
