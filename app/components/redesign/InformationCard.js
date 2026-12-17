// Lib
import React, { useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { IconButton } from 'native-base';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { format } from 'date-fns';

// Config
import { palette, fonts, radius, shadow } from 'app/config/theme';
import { maskIdentifier } from 'app/utility/identifierMask';

// Components
import AppButton from 'app/components/redesign/AppButton';
import YesNoPill, { toYesNo } from 'app/components/ui/YesNoPill';

const DATE_LABELS = ['DOB', 'Start Date', 'End Date', 'Date'];
const PHONE_LABEL = /number|contact|phone|mobile/i;

// Display names for data labels (data keeps its original labels).
const LABEL_TEXT = {
  DOB: 'Date of birth',
  NRIC: 'NRIC',
};
const displayLabel = (label) => {
  if (label == null) return '–';
  if (LABEL_TEXT[label]) return LABEL_TEXT[label];
  const s = String(label);
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
};

// "3 Nov 1960"
const displayDate = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : format(d, 'd MMM yyyy');
};

// "81234567" -> "8123 4567"
const displayPhone = (value) => {
  const s = String(value).trim();
  return /^\d{8}$/.test(s) ? `${s.slice(0, 4)} ${s.slice(4)}` : s;
};

// "FEMALE" -> "Female" (all-caps words only; mixed case is left alone)
const normalCase = (value) => {
  const s = String(value);
  return /[a-z]/.test(s) || !/[A-Z]{2}/.test(s)
    ? s
    : s.toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (m) => m.toUpperCase());
};

// White card with a title, EDIT button and label / value rows
//.
function InformationCard({
  displayData,
  title,
  subtitle,
  handleOnPress = null,
  unMaskedNRIC = null,
  buttonTitle = null,
}) {
  // The reveal is tied to the NRIC shown, not to the displayData array: that
  // array is rebuilt whenever other profile data finishes loading, which used
  // to re-mask the NRIC straight after a tap (SP(m) 17.04).
  const nricKey = String(
    (displayData || []).find((item) => item?.label === 'NRIC')?.value ?? '',
  );
  const [revealedFor, setRevealedFor] = useState(null);
  const revealRequested = revealedFor === nricKey && nricKey !== '';
  const masked = !(revealRequested && unMaskedNRIC);
  // Tapped before the full NRIC arrived: it is revealed once it loads.
  const revealPending = revealRequested && !unMaskedNRIC;

  const itemizedData = (displayData || []).map((item) =>
    item.label === 'NRIC'
      ? {
          ...item,
          value: masked
            ? maskIdentifier(item.value)
            : unMaskedNRIC || maskIdentifier(item.value),
        }
      : item,
  );
  const handleUnmaskNRIC = () => {
    setRevealedFor(revealRequested ? null : nricKey);
  };

  const editButton = handleOnPress ? (
    <AppButton
      title={buttonTitle || 'EDIT'}
      onPress={handleOnPress}
      color="green"
      icon={buttonTitle ? 'add' : 'edit'}
      style={styles.editButton}
    />
  ) : null;

  const renderValue = (data) => {
    if (data === undefined) {
      return <Text style={[styles.fieldValue, styles.muted]}>–</Text>;
    }
    const v = data.value;
    if (data.label === 'NRIC' && v && v !== '-') {
      return <Text style={styles.fieldValue}>{v}</Text>;
    }
    const yn =
      v === 1 || v === true || v === 0 || v === false ? toYesNo(v) : null;
    const ynText =
      typeof v === 'string' && ['YES', 'NO', 'Yes', 'No'].includes(v)
        ? toYesNo(v)
        : null;
    if (yn || ynText) {
      return <YesNoPill value={yn || ynText} style={styles.pill} />;
    }
    if (v === '-' || v === '–' || !v || v === 'null') {
      return <Text style={[styles.fieldValue, styles.muted]}>–</Text>;
    }
    if (v === 'Not available' || v === 'Not set') {
      return <Text style={[styles.fieldValue, styles.muted]}>{v}</Text>;
    }
    let text = v;
    if (DATE_LABELS.includes(data.label)) {
      text = displayDate(v);
    } else if (PHONE_LABEL.test(String(data.label))) {
      text = displayPhone(v);
    } else if (typeof v === 'string') {
      text = normalCase(v);
    }
    return <Text style={styles.fieldValue}>{text}</Text>;
  };

  return (
    <View style={styles.cardContainer}>
      {title || (handleOnPress && !subtitle) ? (
        <View style={styles.header}>
          <Text
            numberOfLines={2}
            style={[styles.titleText, !title ? styles.flex : null]}
          >
            {title}
          </Text>
          {!subtitle ? editButton : null}
        </View>
      ) : null}

      {subtitle ? (
        <View style={styles.header}>
          <Text style={styles.subtitleText}>{subtitle}</Text>
          {editButton}
        </View>
      ) : null}

      {/* Data rows */}
      {itemizedData && itemizedData.length > 0 ? (
        itemizedData.map((data, index) => (
          <View key={index} style={styles.row}>
            <Text style={styles.fieldLabel}>{displayLabel(data?.label)}</Text>
            <View style={styles.valueWrap}>
              {renderValue(data)}
              {data.label === 'NRIC' && (
                <IconButton
                  accessibilityLabel={
                    revealPending
                      ? 'Loading NRIC'
                      : masked
                      ? 'Reveal NRIC'
                      : 'Hide NRIC'
                  }
                  _icon={{
                    as: MaterialCommunityIcons,
                    name: revealPending
                      ? 'timer-sand'
                      : masked
                      ? 'eye-outline'
                      : 'eye',
                    color: palette.primaryStrong,
                    size: 5,
                  }}
                  onPress={handleUnmaskNRIC}
                  // Always tappable: no faint, disabled icon while loading.
                  isDisabled={!nricKey || nricKey === '-'}
                  style={styles.nricToggle}
                  p={2}
                  ml={1}
                />
              )}
            </View>
          </View>
        ))
      ) : (
        <Text style={[styles.fieldValue, styles.muted, styles.empty]}>
          Not available
        </Text>
      )}
    </View>
  );
}

InformationCard.defaultProps = {
  title: null,
  subtitle: null,
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  cardContainer: {
    width: '100%',
    backgroundColor: palette.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 24,
    paddingVertical: 20,
    marginBottom: 16,
    ...shadow.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: palette.borderField,
  },
  titleText: {
    flex: 1,
    paddingRight: 12,
    fontFamily: fonts.bold,
    fontSize: 25,
    color: palette.text,
  },
  subtitleText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 20,
    color: palette.text,
  },
  editButton: { marginVertical: 0, minHeight: 50 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: palette.borderField,
  },
  fieldLabel: {
    fontFamily: fonts.regular,
    fontSize: 17,
    color: palette.text3,
    flexBasis: '40%',
    paddingRight: 12,
    paddingVertical: 12,
  },
  valueWrap: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  fieldValue: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    color: palette.text,
    textAlign: 'right',
    flexShrink: 1,
    paddingVertical: 12,
  },
  muted: { fontFamily: fonts.regular, color: palette.muted },
  empty: { textAlign: 'left' },
  pill: { alignSelf: 'center' },
  nricToggle: {
    minWidth: 44,
    minHeight: 44,
    flexShrink: 0,
  },
});

export default InformationCard;
