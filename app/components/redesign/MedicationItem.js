// Libs
import React, { useContext, useCallback, useRef, useState } from 'react';
import { StyleSheet, TouchableOpacity, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';

// Configurations
import { palette, fonts, radius } from 'app/config/theme';
import AuthContext from 'app/auth/context';
import PrimaryButton from 'app/components/ui/PrimaryButton';

// Utilities
import { formatTimeAMPM } from 'app/utility/miscFunctions';
import { centreDay } from 'app/utility/centreClock';
import formatDateTime from 'app/hooks/useFormatDateTime.js';
import { confirmAndLogMedicationAdministration } from 'app/utility/confirmMedicationAdministration';
import EditDeleteBtn from 'app/components/EditDeleteBtn';
import {
  currentUserId,
  canRecordMedication,
  medicationPermissionMessage,
  medicationWindow,
} from 'app/utility/medicationAdminister';

const MedicationItem = ({
  medID: _medID,
  patientID,
  patientName,
  medName,
  medDosage,
  medTime,
  medNote,
  medStartDate,
  medEndDate,
  medRemarks,
  caregiverId,
  tempCaregiverId,
  date = new Date(),
  onEdit,
  onDelete,
  onRecorded,
}) => {
  const { user } = useContext(AuthContext) || {};
  const owner = JSON.stringify([
    currentUserId(user),
    user?.roleName || user?.role,
    patientID,
  ]);
  const currentOwner = useRef(owner);
  currentOwner.current = owner;
  const generation = useRef(0);
  const focusOwner = useRef(null);
  useFocusEffect(
    useCallback(() => {
      focusOwner.current = owner;
      generation.current += 1;
      return () => {
        focusOwner.current = null;
        generation.current += 1;
      };
    }, [owner]),
  );
  //to check if the medication has ended
  const today = centreDay();
  const startDay = medStartDate && String(medStartDate).slice(0, 10);
  const endDay = medEndDate && String(medEndDate).slice(0, 10);
  const isMedicationEnded = !!endDay && endDay < today;
  // Inline "not the assigned caregiver" warning (replaces the button area).
  const [caregiverPrompt, setCaregiverPrompt] = useState(null);

  const onClickAdminister = () => {
    const version = generation.current;
    confirmAndLogMedicationAdministration({
      user,
      isCurrent: () =>
        currentOwner.current === owner &&
        focusOwner.current === owner &&
        generation.current === version,
      patientID,
      patientName,
      medName,
      medDosage,
      medTime,
      caregiverId,
      tempCaregiverId,
      formatTime: formatTimeAMPM,
      administrationDate: date,
      onRecorded,
      requestCaregiverConfirm: (prompt) => setCaregiverPrompt(prompt),
    });
  };

  const canAdminister = () => {
    return (
      canRecordMedication(user) &&
      medicationWindow(medTime, date).allowed &&
      (!startDay || today >= startDay) &&
      (!endDay || today <= endDay)
    );
  };
  const administerable = canAdminister() && !isMedicationEnded;
  const detailRow = (label, value) => (
    <Text style={styles.detail}>
      <Text style={styles.detailLabel}>{label}: </Text>
      {value}
    </Text>
  );

  return (
    <View>
      <View style={[styles.card, isMedicationEnded && styles.cardEnded]}>
        <View style={styles.medContainer}>
          <View style={styles.iconTile}>
            <MaterialCommunityIcons
              name="pill"
              size={22}
              color={palette.primaryText}
            />
          </View>
          <View style={styles.medTextContainer}>
            <Text style={styles.heading}>{medName}</Text>
            {medDosage ? detailRow('Dose', medDosage) : null}
            {medNote ? (
              <View style={styles.note}>
                <Text style={styles.noteText}>Note: {medNote}</Text>
              </View>
            ) : null}
            {medRemarks ? detailRow('Remarks', medRemarks) : null}
            {medStartDate
              ? detailRow(
                  'Start Date',
                  formatDateTime(new Date(medStartDate), true),
                )
              : null}
            {/* A course without an end date is ongoing (SP(m) 17.14). */}
            {medStartDate || medEndDate
              ? detailRow(
                  'End Date',
                  medEndDate
                    ? formatDateTime(new Date(medEndDate), true)
                    : 'Ongoing',
                )
              : null}
          </View>
          <View style={styles.timeCol}>
            <Text style={styles.medTime}>
              {formatDateTime(new Date(medTime), false)}
            </Text>
            {administerable ? (
              <View style={styles.dueBadge}>
                <Text style={styles.dueText}>Due</Text>
              </View>
            ) : isMedicationEnded ? (
              <View style={[styles.dueBadge, styles.endedBadge]}>
                <Text style={[styles.dueText, styles.endedText]}>Ended</Text>
              </View>
            ) : null}
          </View>
        </View>
        {caregiverPrompt ? (
          <View style={styles.warning} testID="medication_caregiver_warning">
            <View style={styles.warningHead}>
              <View style={styles.warningIcon}>
                <MaterialIcons
                  name="warning"
                  size={18}
                  color={palette.warning}
                />
              </View>
              <View style={styles.flex}>
                <Text style={styles.warningTitle}>
                  You're not the assigned caregiver for{' '}
                  {(
                    caregiverPrompt.patientName || 'this patient'
                  ).toUpperCase()}
                </Text>
                <Text style={styles.warningBody}>
                  Confirm you still want to administer{' '}
                  <Text style={styles.warningStrong}>
                    {caregiverPrompt.medName}
                    {caregiverPrompt.medDosage
                      ? ` (${caregiverPrompt.medDosage})`
                      : ''}
                  </Text>
                  ? If the scheduler accepts the update, it will record your
                  user id as who administered.
                </Text>
              </View>
            </View>
            <View style={styles.warningActions}>
              <PrimaryButton
                title="Cancel"
                variant="secondary"
                style={styles.flex}
                onPress={() => {
                  caregiverPrompt.onCancel?.();
                  setCaregiverPrompt(null);
                }}
                testID="medication_caregiver_cancel"
              />
              <View style={styles.actionGap} />
              <PrimaryButton
                title="Continue"
                variant="warning"
                style={styles.flex}
                onPress={() => {
                  const next = caregiverPrompt.onContinue;
                  setCaregiverPrompt(null);
                  next?.();
                }}
                testID="medication_caregiver_continue"
              />
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={[
              styles.administerContainer,
              !administerable ? styles.administerDisabled : null,
            ]}
            onPress={canAdminister() ? onClickAdminister : () => {}}
            activeOpacity={canAdminister() ? 0.8 : 1}
            disabled={!administerable}
            accessibilityRole="button"
            accessibilityState={{ disabled: !administerable }}
          >
            <Text
              style={[
                styles.administerText,
                !administerable ? styles.administerTextDisabled : null,
              ]}
            >
              {!canRecordMedication(user)
                ? medicationPermissionMessage
                : administerable
                ? 'Log administration'
                : 'Cannot administer today'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
      <EditDeleteBtn
        onDelete={!isMedicationEnded ? onDelete : null}
        onEdit={!isMedicationEnded ? onEdit : null}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.border,
    overflow: 'hidden',
  },
  cardEnded: { backgroundColor: palette.fieldFill },
  medContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 18,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: palette.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medTextContainer: { flex: 1, marginLeft: 14 },
  heading: { fontFamily: fonts.bold, fontSize: 17, color: palette.text },
  detail: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: palette.text3,
    marginTop: 4,
  },
  detailLabel: { fontFamily: fonts.semibold, color: palette.text2 },
  note: {
    alignSelf: 'stretch',
    backgroundColor: palette.favouriteTint,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 8,
  },
  noteText: { fontFamily: fonts.regular, fontSize: 13, color: palette.text2 },
  timeCol: { alignItems: 'flex-end', marginLeft: 12 },
  medTime: { fontFamily: fonts.bold, fontSize: 17, color: palette.text },
  dueBadge: {
    marginTop: 8,
    backgroundColor: palette.warningTint,
    borderRadius: radius.chip,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  dueText: { fontFamily: fonts.semibold, fontSize: 12, color: palette.warning },
  endedBadge: { backgroundColor: palette.fieldFill },
  endedText: { color: palette.muted },
  administerContainer: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: palette.primaryStrong,
  },
  administerDisabled: { backgroundColor: palette.fieldFill },
  administerText: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: palette.white,
  },
  administerTextDisabled: { color: palette.muted },
  warning: {
    backgroundColor: palette.warningStrip,
    borderTopWidth: 1,
    borderColor: palette.warningStripBorder,
    padding: 18,
  },
  warningHead: { flexDirection: 'row', alignItems: 'flex-start' },
  warningIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: palette.warningTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  warningTitle: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: palette.warning,
  },
  warningBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 20,
    color: palette.text2,
    marginTop: 4,
  },
  warningStrong: { fontFamily: fonts.bold, color: palette.text },
  warningActions: { flexDirection: 'row', marginTop: 16 },
  actionGap: { width: 12 },
});

export default MedicationItem;
