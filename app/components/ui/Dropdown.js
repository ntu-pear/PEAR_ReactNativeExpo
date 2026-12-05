import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { palette, type, radius, layout, shadow } from 'app/config/theme';
import { FieldLabel, FieldError } from 'app/components/ui/TextField';

// Select that opens as a menu directly under the field (never a bottom sheet).
// Open field: 2px primaryStrong border, chevron flips up. Selected option:
// primaryTint background + tick. No search box.
//
// options: [{ label, value, group?, dotColor?, icon?, iconSet?, iconBg?, iconColor? }]
// Options sharing a `group` are listed under an uppercase group header.
function Dropdown({
  label,
  required,
  value,
  options = [],
  onChange,
  placeholder = 'Select',
  error,
  disabled = false,
  maxMenuHeight = 420,
  overlay = false, // true floats over content (only safe when the parent has room: Android drops touches outside parent bounds)
  style,
  testID,
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  const choose = (opt) => {
    setOpen(false);
    if (onChange) onChange(opt.value, opt);
  };

  let lastGroup;
  const renderOption = (opt, i) => {
    const isSel = selected && opt.value === selected.value;
    const header =
      opt.group && opt.group !== lastGroup ? (
        <Text key={`g_${opt.group}`} style={styles.group}>
          {opt.group}
        </Text>
      ) : null;
    lastGroup = opt.group;
    const Icon = opt.iconSet === 'MI' ? MaterialIcons : MaterialCommunityIcons;
    return (
      <React.Fragment key={`${String(opt.value)}_${i}`}>
        {header}
        <TouchableOpacity
          style={[styles.option, isSel ? styles.optionSelected : null]}
          onPress={() => choose(opt)}
          testID={testID ? `${testID}_option_${i}` : undefined}
        >
          {opt.dotColor ? (
            <View style={[styles.dot, { backgroundColor: opt.dotColor }]} />
          ) : null}
          {opt.icon ? (
            <View
              style={[
                styles.iconTile,
                { backgroundColor: opt.iconBg || palette.fieldFill },
              ]}
            >
              <Icon
                name={opt.icon}
                size={15}
                color={opt.iconColor || palette.text2}
              />
            </View>
          ) : null}
          <Text
            style={[styles.optionText, isSel ? styles.optionTextSel : null]}
            numberOfLines={1}
          >
            {opt.label}
          </Text>
          {isSel ? (
            <MaterialIcons
              name="check"
              size={20}
              color={palette.primaryStrong}
            />
          ) : null}
        </TouchableOpacity>
      </React.Fragment>
    );
  };

  return (
    <View style={[styles.wrap, open ? styles.wrapOpen : null, style]}>
      <FieldLabel label={label} required={required} />
      <TouchableOpacity
        style={[
          styles.field,
          open ? styles.fieldOpen : null,
          error ? styles.fieldError : null,
          disabled ? styles.fieldDisabled : null,
        ]}
        onPress={() => setOpen((o) => !o)}
        disabled={disabled}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        testID={testID}
      >
        {/* Read-only TextInput so the placeholder is exposed like a native field. */}
        <TextInput
          style={[styles.value, selected ? styles.valueSelected : null]}
          value={selected ? String(selected.label) : ''}
          placeholder={placeholder}
          placeholderTextColor={palette.subtle}
          editable={false}
          pointerEvents="none"
          testID={testID ? `${testID}_value` : undefined}
        />
        <MaterialIcons
          name={open ? 'expand-less' : 'expand-more'}
          size={26}
          color={palette.text2}
        />
      </TouchableOpacity>
      {open ? (
        <View
          style={[
            styles.menu,
            overlay ? styles.menuOverlay : styles.menuInline,
          ]}
        >
          <ScrollView
            style={{ maxHeight: maxMenuHeight }}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {options.map(renderOption)}
          </ScrollView>
        </View>
      ) : null}
      <FieldError message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 16 },
  wrapOpen: { zIndex: 50, elevation: 50 },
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
  fieldOpen: {
    borderWidth: 2,
    borderColor: palette.primaryStrong,
    paddingHorizontal: 15,
  },
  fieldError: { borderColor: palette.now },
  fieldDisabled: { backgroundColor: palette.fieldFill, opacity: 0.7 },
  value: {
    ...type.body,
    fontSize: 18,
    lineHeight: 24,
    color: palette.text,
    flex: 1,
    paddingVertical: 12,
  },
  valueSelected: { fontFamily: type.bodySemibold.fontFamily },
  menu: {
    backgroundColor: palette.surface,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 8,
    ...shadow.dialog,
  },
  menuOverlay: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 6,
    zIndex: 100,
  },
  menuInline: { marginTop: 6 },
  group: {
    ...type.overline,
    color: palette.muted,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 6,
  },
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  optionSelected: { backgroundColor: palette.primaryTint },
  optionText: {
    ...type.body,
    fontSize: 18,
    lineHeight: 24,
    color: palette.text,
    flex: 1,
  },
  optionTextSel: {
    fontFamily: type.bodySemibold.fontFamily,
    color: palette.primaryText,
  },
  dot: { width: 12, height: 12, borderRadius: 3, marginRight: 10 },
  iconTile: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
});

export default Dropdown;
