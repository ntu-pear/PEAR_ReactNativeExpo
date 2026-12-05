import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { sectionColors, fonts, radius } from 'app/config/theme';

// Filled square profile button (design screen 15): icon 32 above the label,
// section fill with a darker bottom edge. Four per row.
// `icon` is a MaterialCommunityIcons name; `vectorIconComponent` is still
// accepted for callers that pass their own icon element.
function PatientProfileCard(props) {
  const {
    vectorIconComponent,
    icon,
    tone = 'clinical',
    text,
    routes,
    patientProfile,
    patientId,
    style,
    testID,
  } = props;

  const navigation = useNavigation();
  const c = sectionColors[tone] || sectionColors.clinical;

  const handleOnPressToNextScreen = () => {
    navigation.navigate(routes, {
      patientProfile: patientProfile,
      patientId: patientId ?? patientProfile?.patientID ?? patientProfile?.id,
    });
  };

  return (
    <View style={[styles.cell, style]}>
      <TouchableOpacity
        onPress={handleOnPressToNextScreen}
        disabled={!text}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={text}
        activeOpacity={0.8}
        style={[
          styles.container,
          { backgroundColor: c.button, borderBottomColor: c.edge },
        ]}
      >
        {icon ? (
          <MaterialCommunityIcons name={icon} size={38} color={c.text} />
        ) : (
          vectorIconComponent
        )}
        <Text style={[styles.label, { color: c.text }]} numberOfLines={2}>
          {text}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  // 4 per row: each cell takes a quarter of the row and pads the button.
  cell: { width: '25%', padding: 7 },
  container: {
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.tile,
    borderBottomWidth: 3,
    paddingHorizontal: 8,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    textAlign: 'center',
    marginTop: 10,
  },
});

export default PatientProfileCard;
