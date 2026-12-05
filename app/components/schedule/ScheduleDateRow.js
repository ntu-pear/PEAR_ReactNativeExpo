// "‹ Thu, 1 Oct 2026 ›" with the view switch on the right, then the
// category legend on its own line (CLAUDE.md "Timeline").
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Platform,
  StyleSheet,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';

import { palette, fonts, radius, categoryColors } from 'app/config/theme';
import Dialog from 'app/components/ui/Dialog';
import { LEGEND_CATEGORIES } from 'app/utility/activityCategory';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
export const formatScheduleDate = (d) =>
  `${DAYS[d.getDay()]}, ${d.getDate()} ${
    MONTHS[d.getMonth()]
  } ${d.getFullYear()}`;

function ChevronButton({ name, onPress, disabled, testID, label }) {
  return (
    <TouchableOpacity
      style={[styles.chevron, disabled ? styles.chevronDisabled : null]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      testID={testID}
    >
      <MaterialIcons
        name={name}
        size={26}
        color={disabled ? palette.subtle : palette.primaryStrong}
      />
    </TouchableOpacity>
  );
}

function ScheduleDateRow({
  date,
  onPrevious,
  onNext,
  disablePrevious,
  disableNext,
  onSelectDate,
  minimumDate,
  maximumDate,
  layoutMode = 'timeline',
  onChangeLayout,
  testID = 'dashboard',
}) {
  const [showPicker, setShowPicker] = useState(false);

  const handlePicked = (event, picked) => {
    if (Platform.OS !== 'ios') setShowPicker(false);
    if (event?.type === 'dismissed' || !picked) return;
    onSelectDate(picked);
  };

  const picker = (
    <DateTimePicker
      value={date}
      mode="date"
      display={Platform.OS === 'ios' ? 'inline' : 'default'}
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      onChange={handlePicked}
      testID={`${testID}_date_picker`}
    />
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <ChevronButton
          name="chevron-left"
          onPress={onPrevious}
          disabled={disablePrevious}
          label="Previous day"
          testID={`${testID}_previous_date`}
        />
        <TouchableOpacity
          onPress={() => setShowPicker(true)}
          accessibilityRole="button"
          accessibilityLabel="Choose date"
          testID={`${testID}_selected_date`}
          style={styles.dateButton}
        >
          <Text style={styles.dateText}>{formatScheduleDate(date)}</Text>
        </TouchableOpacity>
        <ChevronButton
          name="chevron-right"
          onPress={onNext}
          disabled={disableNext}
          label="Next day"
          testID={`${testID}_next_date`}
        />
        <View style={styles.spacer} />
        <View style={styles.switchTrack} accessibilityRole="radiogroup">
          {[
            ['timeline', 'chart-timeline', 'Timeline view'],
            ['patient', 'view-split-vertical', 'Patient view'],
          ].map(([mode, icon, label]) => {
            const sel = layoutMode === mode;
            return (
              <TouchableOpacity
                key={mode}
                style={[styles.switchButton, sel ? styles.switchSel : null]}
                onPress={() => onChangeLayout(mode)}
                accessibilityRole="radio"
                accessibilityLabel={label}
                accessibilityState={{ selected: sel }}
                testID={`${testID}_layout_${mode}`}
              >
                <MaterialCommunityIcons
                  name={icon}
                  size={24}
                  color={sel ? palette.primaryStrong : palette.muted}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
      <View style={styles.legend}>
        {LEGEND_CATEGORIES.map((key) => (
          <View key={key} style={styles.legendItem}>
            <View
              style={[styles.dot, { backgroundColor: categoryColors[key].dot }]}
            />
            <Text style={styles.legendText}>{categoryColors[key].legend}</Text>
          </View>
        ))}
      </View>
      {showPicker && Platform.OS !== 'ios' ? picker : null}
      {Platform.OS === 'ios' ? (
        <Dialog
          visible={showPicker}
          onClose={() => setShowPicker(false)}
          title="Choose date"
          width="50%"
        >
          {picker}
        </Dialog>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 20 },
  row: { flexDirection: 'row', alignItems: 'center' },
  chevron: {
    width: 50,
    height: 50,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: palette.borderControl,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronDisabled: { opacity: 0.5 },
  dateButton: {
    paddingHorizontal: 16,
    minHeight: 50,
    justifyContent: 'center',
  },
  dateText: { fontFamily: fonts.semibold, fontSize: 22, color: palette.text },
  spacer: { flex: 1 },
  switchTrack: {
    flexDirection: 'row',
    backgroundColor: palette.track,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: palette.borderControl,
    padding: 3,
  },
  switchButton: {
    width: 50,
    height: 42,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchSel: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.borderField,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 18 },
  legendItem: { flexDirection: 'row', alignItems: 'center', marginRight: 18 },
  dot: { width: 14, height: 14, borderRadius: 4, marginRight: 8 },
  legendText: { fontFamily: fonts.regular, fontSize: 16, color: palette.text2 },
});

export default ScheduleDateRow;
