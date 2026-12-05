import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { palette, type, radius, layout, fonts } from 'app/config/theme';

// Label above (17 Semi Bold) with red * when required. 60 high, radius 14,
// 1px borderField. Trailing icon for date/time; secure fields get an eye toggle.
export function FieldLabel({ label, required, style }) {
  if (!label) return null;
  return (
    <Text style={[styles.label, style]}>
      {label}
      {required ? <Text style={styles.required}> *</Text> : null}
    </Text>
  );
}

export function FieldError({ message }) {
  if (!message) return null;
  return <Text style={styles.error}>{message}</Text>;
}

function TextField({
  label,
  required,
  value,
  onChangeText,
  placeholder,
  leftIcon,
  rightIcon,
  onRightIconPress,
  secure = false,
  error,
  editable = true,
  rounded = false,
  style,
  inputStyle,
  testID,
  onPress, // makes the whole field a button (date / time pickers)
  ...rest
}) {
  const [hidden, setHidden] = useState(true);
  const trailing = secure
    ? hidden
      ? 'visibility'
      : 'visibility-off'
    : rightIcon;
  const onTrailing = secure ? () => setHidden((h) => !h) : onRightIconPress;

  const field = (
    <View
      style={[
        styles.field,
        rounded ? styles.rounded : null,
        error ? styles.fieldError : null,
        !editable && !onPress ? styles.fieldDisabled : null,
      ]}
    >
      {leftIcon ? (
        <MaterialIcons
          name={leftIcon}
          size={22}
          color={palette.muted}
          style={styles.leftIcon}
        />
      ) : null}
      <TextInput
        style={[styles.input, inputStyle]}
        value={value == null ? '' : String(value)}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.subtle}
        secureTextEntry={secure && hidden}
        editable={editable && !onPress}
        pointerEvents={onPress ? 'none' : 'auto'}
        testID={testID}
        {...rest}
      />
      {trailing ? (
        <TouchableOpacity
          onPress={onTrailing || onPress}
          disabled={!onTrailing && !onPress}
          style={styles.trailing}
          accessibilityLabel={
            secure ? (hidden ? 'Show value' : 'Hide value') : undefined
          }
          testID={testID ? `${testID}_icon` : undefined}
        >
          <MaterialIcons name={trailing} size={22} color={palette.muted} />
        </TouchableOpacity>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.wrap, style]}>
      <FieldLabel label={label} required={required} />
      {onPress ? (
        <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
          {field}
        </TouchableOpacity>
      ) : (
        field
      )}
      <FieldError message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 16 },
  label: {
    ...type.label,
    fontSize: 17,
    lineHeight: 22,
    color: palette.text2,
    marginBottom: 8,
  },
  required: { color: palette.now },
  field: {
    minHeight: 60,
    borderWidth: 1,
    borderColor: palette.borderField,
    borderRadius: radius.input,
    backgroundColor: palette.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  rounded: { borderRadius: radius.pill, paddingHorizontal: 20 },
  fieldError: { borderColor: palette.now },
  fieldDisabled: { backgroundColor: palette.fieldFill },
  leftIcon: { marginRight: 10 },
  input: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 18,
    color: palette.text,
    paddingVertical: 12,
  },
  trailing: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -12,
  },
  error: {
    ...type.small,
    fontSize: 14,
    lineHeight: 18,
    color: palette.now,
    marginTop: 6,
  },
});

export default TextField;
