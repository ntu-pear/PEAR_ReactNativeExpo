import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { format } from 'date-fns';

import patientApi from 'app/api/patient';
import requestDeadline from 'app/utility/requestDeadline';
import { maskIdentifier } from 'app/utility/identifierMask';
import { patientAge } from 'app/utility/patientAge';
import Avatar from 'app/components/ui/Avatar';
import { palette, fonts, radius, layout, profileHero } from 'app/config/theme';
import ProfileHeroBackground from 'app/components/ui/ProfileHeroBackground';

const displayDate = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '–' : format(d, 'd MMM yyyy');
};
const displayPhone = (value) => {
  const s = String(value || '').trim();
  if (!s) return '–';
  return /^\d{8}$/.test(s) ? `${s.slice(0, 4)} ${s.slice(4)}` : s;
};

// Patient profile left panel (design screen 15): photo or initials, name,
// gender and a details card (NRIC masked with eye, date of birth, age, mobile).
function PatientInformationCard(props) {
  const { patientProfile } = props;
  const patientID = patientProfile?.patientID;
  const name = patientProfile?.preferredName || patientProfile?.firstName || '';
  const photo =
    typeof patientProfile?.profilePicture === 'string'
      ? patientProfile.profilePicture
      : null; // a bundled placeholder means "no photo": show initials

  // NRIC reveal: fetch the unmasked value only when the eye is pressed.
  const [revealed, setRevealed] = useState(null);
  const [revealing, setRevealing] = useState(false);
  useEffect(() => {
    setRevealed(null);
  }, [patientID, patientProfile?.nric]);

  const toggleNric = async () => {
    if (revealed) {
      setRevealed(null);
      return;
    }
    if (revealing || !patientID) return;
    setRevealing(true);
    try {
      const response = await requestDeadline(
        patientApi.readPatientV1(patientID, {
          require_auth: true,
          mask: false,
        }),
      );
      const patient = response?.data?.data ?? response?.data;
      const returnedId =
        patient?.patientID ?? patient?.patientId ?? patient?.id;
      const value = String(patient?.nric || patient?.NRIC || '');
      // A value that is still masked is not a full NRIC.
      if (
        response?.ok &&
        String(returnedId) === String(patientID) &&
        value &&
        !/\*/.test(value)
      ) {
        setRevealed(value);
      }
    } catch (error) {
      /* keep the masked value */
    } finally {
      setRevealing(false);
    }
  };

  const nric = patientProfile?.nric;
  const age = patientAge(patientProfile?.dob);
  const gender =
    patientProfile?.gender === 'F'
      ? 'Female'
      : patientProfile?.gender === 'M'
      ? 'Male'
      : '–';

  const detail = (label, value, testID, extra = null) => (
    <View style={styles.detail}>
      <Text style={styles.detailLabel} testID={`${testID}_label`}>
        {label}
      </Text>
      <View style={styles.detailValueRow}>
        <Text style={styles.detailValue} testID={`${testID}_value`}>
          {value}
        </Text>
        {extra}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ProfileHeroBackground />
      {/* White ring around the photo, as in the profile mock-up. */}
      <View style={styles.avatarRing}>
        <Avatar
          testID="patient_profile_picture"
          name={name || '--'}
          uri={photo}
          size={120}
        />
      </View>
      <Text testID="patient_preferred_name" style={styles.name}>
        {name || '–'}
      </Text>
      <Text testID="patient_gender" style={styles.gender}>
        {gender}
      </Text>
      {patientProfile?.preferredLanguage ? (
        <Text testID="patient_preferred_language" style={styles.language}>
          {patientProfile.preferredLanguage}
        </Text>
      ) : null}

      <View style={styles.details}>
        {detail(
          'NRIC',
          revealed || (nric ? maskIdentifier(nric) : '–'),
          'nric',
          nric ? (
            <TouchableOpacity
              onPress={toggleNric}
              style={styles.eye}
              accessibilityRole="button"
              accessibilityLabel={revealed ? 'Hide NRIC' : 'Reveal NRIC'}
              testID="nric_toggle"
            >
              <MaterialIcons
                name={revealed ? 'visibility-off' : 'visibility'}
                size={22}
                color={palette.primaryStrong}
              />
            </TouchableOpacity>
          ) : null,
        )}
        {detail(
          'Date of birth',
          patientProfile?.dob ? displayDate(patientProfile.dob) : '–',
          'dob',
        )}
        {detail('Age', age ?? '–', 'age')}
        {detail(
          'Mobile',
          displayPhone(patientProfile?.handphoneNo),
          'mobile_number',
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Mint identity card with the decorative background behind the content.
  container: {
    alignItems: 'center',
    width: '100%',
    backgroundColor: profileHero.fill,
    borderRadius: radius.formCard - 4,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 16,
  },
  avatarRing: {
    padding: 5,
    borderRadius: 999,
    backgroundColor: palette.surface,
  },
  name: {
    fontFamily: fonts.bold,
    fontSize: 30,
    color: palette.text,
    marginTop: 14,
    textAlign: 'center',
  },
  gender: {
    fontFamily: fonts.regular,
    fontSize: 17,
    color: palette.text3,
    marginTop: 2,
  },
  language: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: palette.muted,
    marginTop: 2,
  },
  details: {
    alignSelf: 'stretch',
    backgroundColor: palette.surface,
    borderRadius: radius.card - 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 18,
  },
  detail: { paddingVertical: 6 },
  detailLabel: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: palette.text3,
  },
  detailValueRow: { flexDirection: 'row', alignItems: 'center' },
  detailValue: {
    fontFamily: fonts.semibold,
    fontSize: 18,
    color: palette.text,
    marginTop: 2,
  },
  eye: {
    width: layout.touchTarget,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default PatientInformationCard;
