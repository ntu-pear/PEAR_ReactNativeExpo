import React from 'react';
import { Button, Icon } from 'native-base';
import { MaterialIcons } from '@expo/vector-icons';
import colors from 'app/config/colors';

// "Favourites only" switch shared by the Dashboard and Patients lists, in the
// app's teal: outlined when off, filled when on.
// compact: small pill that sits at the end of a wrapping button row (Patients).
// Without it the toggle keeps its original full-width layout (Dashboard).
const FULL_LAYOUT = { mx: '5', mt: '2', mb: '1' };
const COMPACT_LAYOUT = {
  size: 'sm',
  borderRadius: 999,
  borderWidth: 1.5,
  mr: '2',
  mt: '2',
};

export default function FavouritesToggle({ active, onPress, testID, compact }) {
  const tint = active ? colors.white : colors.green;
  return (
    <Button
      testID={testID}
      onPress={onPress}
      variant={active ? 'solid' : 'outline'}
      bg={active ? colors.green : 'transparent'}
      borderColor={colors.green}
      _pressed={{ bg: active ? colors.green_lighter : colors.green_lightest }}
      _text={{ color: tint }}
      leftIcon={<Icon as={MaterialIcons} name="star" color={tint} />}
      accessibilityState={{ selected: !!active }}
      {...(compact ? COMPACT_LAYOUT : FULL_LAYOUT)}
    >
      {active ? 'Showing favourites' : 'Favourites only'}
    </Button>
  );
}
