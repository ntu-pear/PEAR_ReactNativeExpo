import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { palette, fonts, radius, lineWidth } from 'app/config/theme';

// The About sections of a patient profile, in display order.
export const ABOUT_SECTION_TITLES = [
  'Patient Information',
  'Patient Preferences',
  'Guardian(s) Information',
  'Social History',
];

// About list on the patient profile (design screens 15-19): one row per
// section, the open section highlighted. `activeSections` holds the open
// section index (or nothing); `onChange` receives the new array.
function PatientAboutList({
  titles = ABOUT_SECTION_TITLES,
  activeSections = [],
  onChange,
}) {
  return (
    <View testID="about_list">
      {titles.map((title, index) => {
        const expanded = activeSections.includes(index);
        return (
          <React.Fragment key={title}>
            {index > 0 ? <View style={styles.separator} /> : null}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={title}
              accessibilityState={{ expanded }}
              onPress={() => onChange?.(expanded ? [] : [index])}
              style={[styles.row, expanded ? styles.rowActive : null]}
            >
              <View
                testID={`accordion_${title.replace(/\s+/g, '_')}_header`}
                style={styles.header}
              >
                <Text
                  style={[styles.title, expanded ? styles.titleActive : null]}
                >
                  {title}
                </Text>
                <MaterialIcons
                  name="chevron-right"
                  size={26}
                  color={expanded ? palette.primaryStrong : palette.muted}
                />
              </View>
            </TouchableOpacity>
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderRadius: radius.tile - 4, marginVertical: 3 },
  separator: {
    height: lineWidth,
    backgroundColor: palette.borderField,
    marginHorizontal: 12,
  },
  rowActive: { backgroundColor: palette.primaryTint },
  header: {
    minHeight: 60,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: 18,
    color: palette.text,
    flexShrink: 1,
  },
  titleActive: { fontFamily: fonts.bold, color: palette.primaryText },
});

export default PatientAboutList;
