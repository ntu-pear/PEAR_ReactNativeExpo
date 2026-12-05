import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { palette, type, radius, layout, shadow } from 'app/config/theme';
import { FieldLabel, FieldError } from 'app/components/ui/TextField';

// Replaces radio buttons. Grey track, selected segment white with a small
// shadow and primaryText. options: [{ label, value }]
function SegmentedToggle({
  label,
  required,
  options = [],
  value,
  onChange,
  error,
  disabled = false,
  style,
  testID,
}) {
  return (
    <View style={[styles.wrap, style]}>
      <FieldLabel label={label} required={required} />
      <View style={styles.track} testID={testID} accessibilityRole="radiogroup">
        {options.map((opt, i) => {
          const sel = opt.value === value;
          return (
            <TouchableOpacity
              key={`${String(opt.value)}_${i}`}
              style={[styles.segment, sel ? styles.segmentSel : null]}
              onPress={() => onChange && onChange(opt.value, opt)}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityState={{ selected: sel, disabled }}
              testID={testID ? `${testID}_${i}` : undefined}
            >
              <Text style={[styles.text, sel ? styles.textSel : null]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <FieldError message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 16 },
  track: {
    flexDirection: 'row',
    backgroundColor: palette.track,
    borderRadius: radius.input,
    padding: 4,
    minHeight: layout.inputHeight,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    minHeight: layout.touchTarget,
  },
  segmentSel: { backgroundColor: palette.surface, ...shadow.segment },
  text: { ...type.body, color: palette.text3 },
  textSel: {
    fontFamily: type.bodySemibold.fontFamily,
    color: palette.primaryText,
  },
});

export default SegmentedToggle;
