import { primaryGuardianId } from 'app/utility/guardianPrimary';
// Libs
import React, { useContext, useState, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Center } from 'native-base';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// API
import patientApi from 'app/api/patient';
import guardianApi from 'app/api/guardian';
import socialHistoryApi from 'app/api/socialHistory';
import AuthContext from 'app/auth/context';

// Config
import routes from 'app/navigation/routes';
import {
  palette,
  fonts,
  radius,
  layout,
  lineWidth,
  sectionColors,
  shadow,
} from 'app/config/theme';

// Components
import PatientInformationCard from 'app/components/PatientInformationCard';
import PatientProfileCard from 'app/components/PatientProfileCard';
import PatientAboutList from 'app/components/PatientAboutList';
import PatientInformationAccordion from 'app/components/PatientInformationAccordion';
import ActivityIndicator from 'app/components/ActivityIndicator';
import requestDeadline from 'app/utility/requestDeadline';
import { splitPostalAddress } from 'app/utility/postalAddress';
import { beginQaTiming, markQaTiming } from 'app/utility/qaProfileTiming';

// Import default placeholder image
const defaultProfilePicture = require('app/assets/placeholder.png');

function PatientProfileScreen(props) {
  const { navigation, route } = props;
  const { user } = useContext(AuthContext) || {};
  const toStr = (v) => (v == null ? '' : String(v));

  const sanitizeGuardianData = (gd) => {
    if (!gd) {
      return null;
    }

    // Extract the actual guardian data from nested structure
    // API returns: { patient_guardian: {...}, relationshipName: "..." }
    const guardianData = gd.patient_guardian || gd;
    const relationshipName = gd.relationshipName || gd.relationship;

    // Helper to get value from multiple possible keys
    const getValue = (obj, keys) => {
      for (const key of keys) {
        if (obj[key] !== undefined && obj[key] !== null) {
          return obj[key];
        }
      }
      return undefined;
    };

    // Normalize field names to camelCase as expected by the Edit screen
    const normalized = {
      guardianID: getValue(guardianData, [
        'guardianID',
        'guardian_id',
        'GuardianID',
        'id',
        'ID',
      ]),
      firstName: getValue(guardianData, [
        'firstName',
        'first_name',
        'FirstName',
        'given_name',
        'givenName',
      ]),
      lastName: getValue(guardianData, [
        'lastName',
        'last_name',
        'LastName',
        'family_name',
        'familyName',
        'surname',
      ]),
      preferredName: getValue(guardianData, [
        'preferredName',
        'preferred_name',
        'PreferredName',
        'nickname',
      ]),
      nric: toStr(
        getValue(guardianData, ['nric', 'NRIC', 'Nric', 'nric_no', 'NRIC_No']),
      ),
      NRIC: toStr(
        getValue(guardianData, ['NRIC', 'nric', 'Nric', 'nric_no', 'NRIC_No']),
      ),
      contactNo: getValue(guardianData, [
        'contactNo',
        'contact_no',
        'ContactNo',
        'phoneNumber',
        'phone_number',
        'contact_number',
      ]),
      gender: getValue(guardianData, ['gender', 'Gender', 'sex', 'Sex']),
      dob: getValue(guardianData, [
        'dob',
        'DOB',
        'dateOfBirth',
        'date_of_birth',
        'DateOfBirth',
      ]),
      address: getValue(guardianData, [
        'address',
        'Address',
        'home_address',
        'homeAddress',
      ]),
      postalCode: getValue(guardianData, [
        'postalCode',
        'postal_code',
        'PostalCode',
        'postal',
        'Postal',
      ]),
      tempAddress: getValue(guardianData, [
        'tempAddress',
        'temp_address',
        'TempAddress',
        'temporary_address',
      ]),
      tempPostalCode: getValue(guardianData, [
        'tempPostalCode',
        'temp_postal_code',
        'TempPostalCode',
        'temp_postal',
      ]),
      email: getValue(guardianData, [
        'email',
        'Email',
        'EMAIL',
        'email_address',
      ]),
      relationshipID: getValue(guardianData, [
        'relationshipID',
        'relationship_id',
        'RelationshipID',
        'relation_id',
      ]),
      relationship:
        relationshipName ||
        getValue(guardianData, [
          'relationship',
          'Relationship',
          'relation',
          'Relation',
        ]),
      isActive: getValue(guardianData, [
        'isActive',
        'is_active',
        'IsActive',
        'active',
        'Active',
      ]),
    };

    // Ensure NRIC fields are strings
    const nricValue = toStr(normalized.NRIC || normalized.nric);
    normalized.NRIC = nricValue;
    normalized.nric = nricValue;

    return normalized;
  };

  const getPatientIdFromParams = (p = {}) => {
    // direct
    const direct =
      p.patientId ?? p.patientID ?? p.PatientID ?? p.PatientId ?? p.id ?? null;

    if (direct) {
      return direct;
    }

    // nested in patientProfile
    const prof = p.patientProfile || {};
    return (
      prof.patientID ?? prof.patientId ?? prof.PatientID ?? prof.id ?? null
    );
  };

  const [patientProfile, setPatientProfile] = useState({});
  // Open About section on the right panel; closed per patient.
  const [aboutSections, setAboutSections] = useState([]);
  const [guardianData, setGuardianData] = useState({});
  const [socialHistoryData, setSocialHistoryData] = useState({});
  const [isPatientLoading, setIsPatientLoading] = useState(true);
  const [isSocialHistoryLoading, setIsSocialHistoryLoading] = useState(true);
  const [isGuardianLoading, setIsGuardianLoading] = useState(true);
  const patientID = getPatientIdFromParams(route?.params || {});
  const [aboutFor, setAboutFor] = useState(patientID);
  if (aboutFor !== patientID) {
    setAboutFor(patientID);
    setAboutSections([]);
  }
  const [retryVersion, setRetryVersion] = useState(0);
  const [patientError, setPatientError] = useState(null);
  const [guardianError, setGuardianError] = useState(null);
  const [socialHistoryError, setSocialHistoryError] = useState(null);
  const loadError = (response) =>
    response?.status
      ? `Unable to load this section (HTTP ${response.status}). Try again or sign in again.`
      : 'Unable to load this section. Check the VPN connection and try again.';
  const roleName = (user?.roleName || user?.role || '').toUpperCase();
  const isSupervisor = roleName === 'SUPERVISOR';
  const isDoctor = roleName === 'DOCTOR';
  const isGuardian = roleName === 'GUARDIAN';
  const isCaregiver = roleName === 'CAREGIVER';
  const canViewRoutine = isSupervisor || isGuardian || isCaregiver;
  const canManageActivityPreference = isSupervisor;
  const canViewActivityOverview = isSupervisor || isCaregiver;
  const canViewDoctorNotes = isSupervisor || isDoctor;

  const currentLoad = useRef(null);

  // Main patient data retrieval with transformation
  const getPatient = async (id, isCurrent, profileTiming) => {
    const requestTiming = beginQaTiming('patient-read', profileTiming);
    setIsPatientLoading(true);
    try {
      // Helper functions
      const toStr = (v) => (v === undefined || v === null ? '' : String(v));
      const nonEmpty = (v) => {
        const s = toStr(v).trim();
        return s.length ? s : '';
      };
      const getPath = (obj, path) =>
        path
          .split('.')
          .reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
      const pickFirstFrom = (obj, paths) => {
        for (const p of paths) {
          const v = p.includes('.') ? getPath(obj, p) : obj[p];
          const s = nonEmpty(v);
          if (s) {
            return s;
          }
        }
        return '';
      };
      const toISODateOrNull = (v) => {
        if (!v) {
          return null;
        }
        const d = new Date(v);
        return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
      };
      const toGenderLetter = (g) => {
        const s = toStr(g).trim().toUpperCase();
        if (s.startsWith('F')) {
          return 'F';
        }
        if (s.startsWith('M')) {
          return 'M';
        }
        return '';
      };

      let ui = null;

      // Try new Patient Service V1
      const v1 = await requestDeadline(
        patientApi.readPatientV1(id, { require_auth: true, mask: true }),
      );
      markQaTiming(requestTiming, 'response', {
        status: v1?.status,
        requestDurationMs: v1?.duration,
      });
      if (!isCurrent()) {
        return;
      }
      if (!v1?.ok) {
        markQaTiming(profileTiming, 'error', { status: v1?.status });
        setPatientError(loadError(v1));
        return;
      }

      if (v1?.ok && v1.data) {
        // Handle nested data structure - check if data is inside v1.data.data
        const p = v1.data.data || v1.data || {};
        const returnedId = p.patient_id ?? p.id ?? p.patientID;
        if (returnedId == null || String(returnedId) !== String(id)) {
          setPatientError(
            'The patient service returned unexpected patient information. Try again.',
          );
          return;
        }

        const first = pickFirstFrom(p, [
          'first_name',
          'firstName',
          'given_name',
          'givenName',
        ]);
        const last = pickFirstFrom(p, [
          'last_name',
          'lastName',
          'family_name',
          'familyName',
          'surname',
        ]);
        const fullRaw = pickFirstFrom(p, [
          'name',
          'full_name',
          'fullName',
          'display_name',
          'displayName',
        ]);
        const full =
          nonEmpty(first) && nonEmpty(last)
            ? `${first} ${last}`.trim()
            : fullRaw;
        const preferred =
          nonEmpty(
            pickFirstFrom(p, [
              'preferredName',
              'preferred_name',
              'nickname',
              'nick_name',
              'short_name',
            ]),
          ) ||
          nonEmpty(first) ||
          full;
        // Fallback: derive first/last from preferred or full name if API didn't provide them
        let firstFinal = nonEmpty(first);
        let lastFinal = nonEmpty(last);

        const baseName = nonEmpty(preferred) || nonEmpty(full); // prefer PreferredName, else FullName
        if (!firstFinal && !lastFinal && baseName) {
          const parts = baseName.split(/\s+/).filter(Boolean);
          firstFinal = parts[0] || '';
          lastFinal = parts.length > 1 ? parts.slice(1).join(' ') : '';
        }

        const nric = pickFirstFrom(p, [
          'nric',
          'NRIC',
          'nric_no',
          'national_id',
          'nationalId',
          'id_no',
          'identifiers.national_id',
          'identification.nric',
        ]);

        const phone = pickFirstFrom(p, [
          'handphoneNo',
          'PhoneNumber',
          'phone',
          'mobile',
          'mobile_number',
          'phone_number',
          'contact.mobile',
          'contact.phone',
        ]);

        // PROFILE PICTURE WITH FALLBACK
        let picture = pickFirstFrom(p, [
          'profilePicture',
          'profile_picture',
          'profile_photo',
          'photoUrl',
          'avatar',
          'profilePhoto',
          'avatar_url',
        ]);

        // Validate profile picture (must not be null, empty, whitespace, or literal "string")
        const hasValidProfilePicture =
          picture &&
          typeof picture === 'string' &&
          picture.trim().length > 0 &&
          picture.trim().toLowerCase() !== 'string';

        if (!hasValidProfilePicture) {
          picture = defaultProfilePicture;
        }

        const genderLetter = toGenderLetter(p.gender || p.Gender || p.sex);

        const dobISO = toISODateOrNull(
          p.dateOfBirth ||
            p.DateOfBirth ||
            p.dob ||
            p.date_of_birth ||
            p.birth_date ||
            p.birthDate,
        );

        // Address + Postal normalisation
        const fullAddressRaw = pickFirstFrom(p, [
          'address',
          'Address',
          'home_address',
          'homeAddress',
          'residential_address',
        ]);
        const postalRaw = pickFirstFrom(p, [
          'postal_code',
          'postalCode',
          'postal',
          'zip',
          'zipCode',
        ]);

        const { address: Address, postalCode: PostalCode } = splitPostalAddress(
          fullAddressRaw,
          postalRaw,
        );

        const toBool01 = (v) =>
          v === true || v === 1 || v === '1' || v === 'true';

        // TEMP Address + Postal normalisation (v1 → UI)
        const fullTempAddrRaw = pickFirstFrom(p, [
          'tempAddress',
          'TempAddress',
          'temporary_address',
          'temp_address',
        ]);
        const tempPostalRaw = pickFirstFrom(p, [
          'temp_postal_code',
          'tempPostalCode',
          'TempPostalCode',
        ]);

        const { address: TempAddress, postalCode: TempPostalCode } =
          splitPostalAddress(fullTempAddrRaw, tempPostalRaw);

        // Home telephone
        const HomeNo = toStr(
          pickFirstFrom(p, ['homeNo', 'home_number', 'homeNumber', 'HomeNo']),
        );

        ui = {
          ...p,
          patientID: p.patient_id || p.id || p.patientID || id,

          // names
          firstName: firstFinal,
          FirstName: firstFinal,
          lastName: lastFinal,
          LastName: lastFinal,
          fullName: nonEmpty(full),
          FullName: nonEmpty(full),
          preferredName: preferred,
          PreferredName: preferred,
          Address,
          address: Address,
          PostalCode,
          postalCode: PostalCode,

          // Temporary
          TempAddress,
          tempAddress: TempAddress,
          TempPostalCode,
          tempPostalCode: TempPostalCode,

          // Home phone
          HomeNo,
          homeNo: HomeNo,

          // identifiers & contact
          nric: toStr(nric),
          NRIC: toStr(nric),
          handphoneNo: toStr(phone),
          PhoneNumber: toStr(phone),

          // other
          gender: genderLetter,
          Gender: genderLetter,
          preferredLanguage: pickFirstFrom(p, [
            'preferred_language',
            'preferredLanguageId',
            'language',
          ]),
          PreferredLanguage: pickFirstFrom(p, [
            'preferred_language',
            'preferredLanguageId',
            'language',
          ]),
          dob: dobISO,
          DateOfBirth: dobISO,
          profilePicture: picture, // Will be either URL or default placeholder
          isActive:
            typeof p.isActive === 'boolean'
              ? p.isActive
              : p.isActive === '1' || p.isActive === 1 || p.is_active === true,
          startDate: p.startDate || p.start_date || null,
          isRespiteCare: toBool01(
            p.isRespiteCare ?? p.IsRespiteCare ?? p.respite_care,
          ),
          IsRespiteCare: toBool01(
            p.isRespiteCare ?? p.IsRespiteCare ?? p.respite_care,
          ),
          privacyLevel:
            p.privacyLevel ??
            p.privacy_level ??
            p.PrivacyLevel ??
            p.accessLevelSensitive ??
            null, // 0 or missing means no level has been set
        };

        // Optional or masked fields must not erase a successfully returned patient.
        setPatientProfile(ui);
        markQaTiming(profileTiming, 'data-ready', { status: v1.status });
      } else {
        setPatientError(
          'The patient service returned no patient information. Try again.',
        );
      }
    } catch (error) {
      markQaTiming(requestTiming, 'error');
      markQaTiming(profileTiming, 'error');
      if (isCurrent()) {
        setPatientError(loadError());
      }
    } finally {
      if (isCurrent()) {
        setIsPatientLoading(false);
      }
    }
  };

  const retrieveGuardian = async (id, isCurrent, profileTiming) => {
    const requestTiming = beginQaTiming('guardian-read', profileTiming);
    setIsGuardianLoading(true);
    try {
      const [guardianResult, allocationResult] = await Promise.allSettled([
        requestDeadline(guardianApi.getPatientGuardian(id, false)),
        typeof guardianApi.getPatientAllocation === 'function'
          ? requestDeadline(guardianApi.getPatientAllocation(id))
          : Promise.resolve(null),
      ]);
      if (guardianResult.status !== 'fulfilled') {
        throw guardianResult.reason;
      }
      const resp = guardianResult.value;
      const primaryId = primaryGuardianId(
        allocationResult.status === 'fulfilled' ? allocationResult.value : null,
        id,
      );
      markQaTiming(requestTiming, 'response', {
        status: resp?.status,
        requestDurationMs: resp?.duration,
      });
      if (!isCurrent()) {
        return;
      }

      if (resp?.ok && resp?.data) {
        // The API returns: { data: [{ patient: {...}, patient_guardians: [...] }] }
        let responseData = resp.data.data || resp.data;

        // If it's an array, get the first element
        if (Array.isArray(responseData) && responseData.length > 0) {
          const returnedRows = responseData;
          responseData = responseData.find(
            (row) =>
              String(row?.patient?.id ?? row?.patient?.patientID) ===
              String(id),
          );
          if (returnedRows.length && !responseData) {
            throw new Error(
              'The guardian response did not match this patient.',
            );
          }
        }
        // Extract guardians from patient_guardians array
        let guardianArray = [];
        if (
          responseData?.patient_guardians &&
          Array.isArray(responseData.patient_guardians)
        ) {
          guardianArray = responseData.patient_guardians;
        } else if (responseData?.patient_guardians) {
          guardianArray = [responseData.patient_guardians];
        }

        if (
          guardianArray.length > 0 &&
          String(
            responseData?.patient?.id ?? responseData?.patient?.patientID,
          ) !== String(id)
        ) {
          throw new Error('The guardian response did not match this patient.');
        }
        // API ordering does not identify the primary guardian: allocation does.
        if (guardianArray.length > 0) {
          const guardians = guardianArray
            .map(sanitizeGuardianData)
            .map((guardian) => ({
              ...guardian,
              isPrimary:
                primaryId == null
                  ? null
                  : String(guardian.guardianID) === primaryId,
            }))
            // Primary guardian is always shown first, as Guardian 1, for
            // every patient (SP(m) 17.07). The sort is stable otherwise.
            .sort((a, b) => (b.isPrimary === true) - (a.isPrimary === true));
          const structured = {
            guardian: guardians[0],
            additionalGuardian: guardians[1] ?? null,
          };
          setGuardianData(structured);
        } else {
          setGuardianData({});
        }
      } else {
        setGuardianError(loadError(resp));
      }
    } catch (error) {
      markQaTiming(requestTiming, 'error');
      if (isCurrent()) {
        setGuardianError(loadError());
      }
    } finally {
      if (isCurrent()) {
        setIsGuardianLoading(false);
      }
    }
  };

  const retrieveSocialHistory = async (id, isCurrent, profileTiming) => {
    const requestTiming = beginQaTiming('social-read', profileTiming);
    setIsSocialHistoryLoading(true);
    try {
      const resp = await requestDeadline(socialHistoryApi.getSocialHistory(id));
      markQaTiming(requestTiming, 'response', {
        status: resp?.status,
        requestDurationMs: resp?.duration,
      });
      if (!isCurrent()) {
        return;
      }

      // Patient v1 returns this specific 404 when the patient has no record yet.
      // Authorization failures and unknown 404s must remain visible errors.
      if (
        resp?.status === 404 &&
        resp?.data?.detail === 'Social history record not found for the patient'
      ) {
        setSocialHistoryData({});
        setSocialHistoryError(null);
      } else if (resp?.ok) {
        let payload = resp?.data?.data ?? resp?.data;
        if (Array.isArray(payload)) {
          payload = payload[0];
        }

        // Patient Service v1 response - normalize to UI format
        const normalized = payload
          ? {
              id: payload.id,
              socialHistoryId: payload.id,
              patientId: payload.patientId,

              liveWithDescription: payload.liveWithDescription,
              liveWithListId: payload.liveWithListId,
              educationDescription: payload.educationDescription,
              educationListId: payload.educationListId,
              occupationDescription: payload.occupationDescription,
              occupationListId: payload.occupationListId,
              religionDescription: payload.religionDescription,
              religionListId: payload.religionListId,
              petDescription: payload.petDescription,
              petListId: payload.petListId,
              dietDescription: payload.dietDescription,
              dietListId: payload.dietListId,

              exercise: payload.exercise,
              sexuallyActive: payload.sexuallyActive,
              drugUse: payload.drugUse,
              caffeineUse: payload.caffeineUse,
              alcoholUse: payload.alcoholUse,
              tobaccoUse: payload.tobaccoUse,
              secondhandSmoker: payload.secondHandSmoker,
            }
          : {};

        setSocialHistoryData(normalized);
      } else {
        setSocialHistoryError(loadError(resp));
      }
    } catch (error) {
      markQaTiming(requestTiming, 'error');
      if (isCurrent()) {
        setSocialHistoryError(loadError());
      }
    } finally {
      if (isCurrent()) {
        setIsSocialHistoryLoading(false);
      }
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      const scope = {
        active: true,
        timing: beginQaTiming('profile'),
        layoutReported: false,
        guardianStarted: false,
        socialHistoryStarted: false,
      };
      currentLoad.current = scope;
      const isCurrent = () => scope.active;
      setPatientProfile({});
      setGuardianData(null);
      setSocialHistoryData(null);
      setPatientError(null);
      setGuardianError(null);
      setSocialHistoryError(null);
      if (!patientID) {
        setPatientError(
          'No patient was selected. Return to Patients and select a patient.',
        );
        setIsPatientLoading(false);
        return () => {
          scope.active = false;
        };
      }
      setIsPatientLoading(true);
      setIsGuardianLoading(true);
      setIsSocialHistoryLoading(true);
      getPatient(patientID, isCurrent, scope.timing);
      return () => {
        scope.active = false;
        markQaTiming(scope.timing, 'blur');
      };
      // Functions use only the supplied ID and the per-focus lifecycle guard.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [patientID, retryVersion]),
  );

  const loadGuardian = () => {
    const scope = currentLoad.current;
    if (!scope?.active || scope.guardianStarted) {
      return;
    }
    scope.guardianStarted = true;
    retrieveGuardian(patientID, () => scope.active, scope.timing);
  };
  const loadSocialHistory = () => {
    const scope = currentLoad.current;
    if (!scope?.active || scope.socialHistoryStarted) {
      return;
    }
    scope.socialHistoryStarted = true;
    retrieveSocialHistory(patientID, () => scope.active, scope.timing);
  };

  // Section card (Clinical / Daily care / Personal): tinted card with a white
  // header card (icon + title) and filled square buttons, 4 per row.
  const SECTION_META = {
    clinical: { title: 'Clinical', icon: 'stethoscope' },
    dailyCare: { title: 'Daily care', icon: 'white-balance-sunny' },
    personal: { title: 'Personal', icon: 'heart-outline' },
  };
  const renderSection = (tone, children) => {
    const c = sectionColors[tone];
    const meta = SECTION_META[tone];
    return (
      <View
        style={[styles.section, { backgroundColor: c.card }]}
        testID={`section_${tone}`}
      >
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionIcon, { backgroundColor: c.button }]}>
            <MaterialCommunityIcons name={meta.icon} size={26} color={c.text} />
          </View>
          <Text style={[styles.sectionTitle, { color: c.text }]}>
            {meta.title}
          </Text>
        </View>
        {/* Tiles in A to Z order within each section, so a tile such as
            Doctor's Note or Schedule is easy to find (SP(m) 17.04/17.09/17.11). */}
        <View style={styles.tiles}>
          {children
            .filter(Boolean)
            .sort((a, b) =>
              String(a.props.text).localeCompare(String(b.props.text)),
            )}
        </View>
      </View>
    );
  };
  const tile = (tone, icon, text, testID, route, extra = {}) => (
    <PatientProfileCard
      key={testID}
      tone={tone}
      icon={icon}
      testID={testID}
      text={text}
      navigation={navigation}
      routes={route}
      {...extra}
    />
  );
  const withProfile = { patientProfile };
  const withId = { patientId: patientID };
  const withBoth = { patientProfile, patientId: patientID };
  const canViewHistory = ['SUPERVISOR', 'CAREGIVER', 'DOCTOR'].includes(
    String(user?.roleName || user?.role || '').toUpperCase(),
  );

  const sectionCards = (
    <>
      {renderSection('clinical', [
        tile(
          'clinical',
          'allergy',
          'Allergy',
          `allergy_${patientID}`,
          routes.PATIENT_ALLERGY,
          withBoth,
        ),
        tile(
          'clinical',
          'heart-pulse',
          'Vital',
          `vital_${patientID}`,
          routes.PATIENT_VITAL,
          withBoth,
        ),
        tile(
          'clinical',
          'pill',
          'Medication',
          `medication_${patientID}`,
          routes.PATIENT_MEDICATION,
          withId,
        ),
        tile(
          'clinical',
          'file-document-outline',
          'Prescriptions',
          `prescription_${patientID}`,
          routes.PATIENT_PRESCRIPTION,
          withId,
        ),
        tile(
          'clinical',
          'alert-outline',
          'Problem Log',
          `problemLog_${patientID}`,
          routes.PATIENT_PROBLEM_LOG,
          withProfile,
        ),
        tile(
          'clinical',
          'clipboard-plus-outline',
          'Medical History',
          `medicalHistory_${patientID}`,
          routes.PATIENT_MEDICAL_HISTORY,
          withProfile,
        ),
        canViewDoctorNotes
          ? tile(
              'clinical',
              'note-edit-outline',
              "Doctor's Note",
              `doctorNote_${patientID}`,
              routes.DOCTORNOTE_SCREEN,
              withProfile,
            )
          : null,
        canViewHistory
          ? tile(
              'clinical',
              'history',
              'History',
              `history_${patientID}`,
              routes.PATIENT_HISTORY,
              withProfile,
            )
          : null,
      ])}
      {renderSection('dailyCare', [
        tile(
          'dailyCare',
          'calendar-month-outline',
          'Schedule',
          `schedule_${patientID}`,
          routes.PATIENT_SCHEDULE,
          withBoth,
        ),
        canViewRoutine
          ? tile(
              'dailyCare',
              'clock-outline',
              'Activity Routine',
              `activityRoutine_${patientID}`,
              routes.PATIENT_ROUTINE,
              withProfile,
            )
          : null,
        canViewActivityOverview
          ? tile(
              'dailyCare',
              'format-list-bulleted',
              'Activity Overview',
              `activityOverview_${patientID}`,
              routes.PATIENT_ACTIVITY_OVERVIEW,
              withBoth,
            )
          : null,
        canManageActivityPreference
          ? tile(
              'dailyCare',
              'heart-outline',
              'Activity Preference',
              `activityPreference_${patientID}`,
              routes.ACTIVITY_PREFERENCE,
              withBoth,
            )
          : null,
        tile(
          'dailyCare',
          'wheelchair-accessibility',
          'Mobility Aids',
          `mobilityAid_${patientID}`,
          routes.PATIENT_MOBILITY_AIDS,
          withProfile,
        ),
      ])}
      {renderSection('personal', [
        tile(
          'personal',
          'image-multiple-outline',
          'Photo Album',
          `photoAlbum_${patientID}`,
          routes.PATIENT_PHOTO_ALBUM,
          withProfile,
        ),
        tile(
          'personal',
          'beach',
          'Holiday',
          `holiday_${patientID}`,
          routes.PATIENT_HOLIDAY,
          withProfile,
        ),
      ])}
    </>
  );

  return (
    <>
      {isPatientLoading ||
      (!patientError &&
        String(patientProfile.patientID) !== String(patientID)) ? (
        <ActivityIndicator visible />
      ) : patientError ? (
        <Center flex={1} p={6} backgroundColor={palette.background}>
          <Text
            testID="patient-load-error"
            accessibilityRole="alert"
            style={styles.errorText}
          >
            {patientError}
          </Text>
          <Button
            testID="patient-load-retry"
            mt={4}
            onPress={() => setRetryVersion((v) => v + 1)}
          >
            Try Again
          </Button>
        </Center>
      ) : (
        <View style={styles.screen}>
          {/* Left panel: identity, details and About list */}
          <ScrollView
            testID={`${patientID}_scroll_view`}
            style={styles.sidebar}
            contentContainerStyle={styles.sidebarContent}
          >
            <View
              testID={'profile'}
              onLayout={() => {
                const scope = currentLoad.current;
                if (
                  scope?.active &&
                  !scope.layoutReported &&
                  String(patientProfile.patientID) === String(patientID)
                ) {
                  scope.layoutReported = true;
                  markQaTiming(scope.timing, 'layout-ready');
                }
              }}
            >
              <PatientInformationCard
                patientProfile={patientProfile}
                navigation={navigation}
              />
            </View>
            <View style={styles.sectionDivider} />
            <Text style={styles.aboutLabel}>ABOUT</Text>
            <PatientAboutList
              activeSections={aboutSections}
              onChange={setAboutSections}
            />
          </ScrollView>
          {/* Right: section cards, or the selected About section */}
          <ScrollView
            style={styles.main}
            contentContainerStyle={styles.mainContent}
          >
            {aboutSections.length > 0 ? null : sectionCards}
            <PatientInformationAccordion
              patientID={patientID}
              patientProfile={patientProfile}
              guardianData={guardianData}
              socialHistoryData={socialHistoryData}
              guardianLoading={isGuardianLoading}
              guardianError={guardianError}
              socialHistoryLoading={isSocialHistoryLoading}
              socialHistoryError={socialHistoryError}
              onRetry={() => setRetryVersion((v) => v + 1)}
              onLoadGuardian={loadGuardian}
              onLoadSocialHistory={loadSocialHistory}
              activeSections={aboutSections}
              onActiveSectionsChange={setAboutSections}
              showList={false}
            />
          </ScrollView>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: palette.background,
  },
  sidebar: {
    width: layout.profileSidebarWidth,
    flexGrow: 0,
    backgroundColor: palette.surface,
    borderRightWidth: 1,
    borderRightColor: palette.borderField,
  },
  sidebarContent: { padding: 24 },
  // Line between the patient's details and the About list.
  sectionDivider: {
    height: lineWidth,
    backgroundColor: palette.borderField,
    marginTop: 24,
  },
  aboutLabel: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    letterSpacing: 1,
    color: palette.text3,
    marginTop: 20,
    marginBottom: 8,
    marginLeft: 4,
  },
  main: { flex: 1 },
  mainContent: { padding: 24, paddingBottom: 48 },
  section: {
    borderRadius: radius.card,
    padding: 12,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: radius.tile,
    padding: 12,
    margin: 7,
    ...shadow.segment,
  },
  sectionIcon: {
    width: 52,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 25 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap' },
  errorText: {
    fontFamily: fonts.regular,
    fontSize: 17,
    color: palette.text2,
    textAlign: 'center',
  },
});

export default PatientProfileScreen;
