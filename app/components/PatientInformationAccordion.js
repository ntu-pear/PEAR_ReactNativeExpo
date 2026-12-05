/*eslint eslint-comments/no-unlimited-disable: error */
// Libs
import { Button, Text } from 'native-base';
import { guardianRoleLabel } from 'app/utility/guardianPrimary';
import { maskIdentifier } from 'app/utility/identifierMask';
import { socialHistoryVisibleLabels } from 'app/utility/socialHistoryFields';
import React, {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useContext,
} from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';

// Hooks
import useGetSelectionOptions from 'app/hooks/useGetSelectionOptions';

// API
import patientApi from 'app/api/patient';
import AuthContext from 'app/auth/context';
import requestDeadline from 'app/utility/requestDeadline';

// Configurations
import routes from 'app/navigation/routes';
import { palette, fonts } from 'app/config/theme';

// Components
import InformationCard from 'app/components/redesign/InformationCard';
import PatientAboutList from 'app/components/PatientAboutList';

// Helper functions (defined outside component to avoid recreation)
const pick = (...vals) => {
  for (const v of vals) {
    if (v !== undefined && v !== null && v !== '') {
      return v;
    }
  }
  return '';
};

const maskNRIC = maskIdentifier;

const triStateLabel = (v) => {
  if (v === undefined || v === null || v === '') {
    return '-';
  }
  const n = Number(v);
  if (n === 1) {
    return 'YES';
  }
  if (n === 0) {
    return 'NO';
  }
  return 'Not available';
};

const optionLabelById = (options, id) => {
  if (!options || !Array.isArray(options) || id === undefined || id === null) {
    return '';
  }
  const needle = Number(id);
  const found = options.find((o) => Number(o.value) === needle);
  return found?.label || '';
};

const hasEditableGuardian = (guardian) =>
  guardian != null &&
  typeof guardian === 'object' &&
  !Array.isArray(guardian) &&
  (typeof guardian.guardianID === 'string' ||
    (typeof guardian.guardianID === 'number' &&
      Number.isSafeInteger(guardian.guardianID))) &&
  /^[1-9]\d*$/.test(String(guardian.guardianID));

function PatientInformationAccordion({
  patientID,
  patientProfile,
  guardianData,
  socialHistoryData,
  guardianLoading = false,
  guardianError,
  socialHistoryLoading = false,
  socialHistoryError,
  onRetry,
  onLoadGuardian,
  onLoadSocialHistory,
  // Split layout (design 15-19): the profile screen shows the About rows
  // (PatientAboutList) in its left panel and this component's section cards on
  // the right. Pass activeSections + onActiveSectionsChange to control which
  // section is open, and showList={false} to hide the built-in rows.
  activeSections: controlledSections,
  onActiveSectionsChange,
  showList = true,
}) {
  const navigation = useNavigation();
  const { user } = useContext(AuthContext) || {};
  const canWriteSocialHistory =
    String(user?.roleName || user?.role || '').toUpperCase() === 'SUPERVISOR';

  // Only state that truly needs to be stateful
  const [ownSections, setOwnSections] = useState([]);
  const activeSections = controlledSections ?? ownSections;
  const [unMaskedPatientNRIC, setUnMaskedPatientNRIC] = useState({
    patientId: null,
    value: '',
  });

  useEffect(() => {
    if (activeSections.includes(2)) {
      onLoadGuardian?.();
    }
    if (activeSections.includes(3)) {
      onLoadSocialHistory?.();
    }
  }, [activeSections, onLoadGuardian, onLoadSocialHistory]);

  // Social History list option lookups (used when API returns only list IDs)
  const needsSocialOptions = activeSections.includes(3);
  const { data: liveWithOptions } = useGetSelectionOptions(
    'livewith',
    needsSocialOptions,
  );
  const { data: educationOptions } = useGetSelectionOptions(
    'education',
    needsSocialOptions,
  );
  const { data: occupationOptions } = useGetSelectionOptions(
    'occupation',
    needsSocialOptions,
  );
  const { data: religionOptions } = useGetSelectionOptions(
    'religion',
    needsSocialOptions,
  );
  const { data: petOptions } = useGetSelectionOptions(
    'pet',
    needsSocialOptions,
  );
  const { data: dietOptions } = useGetSelectionOptions(
    'diet',
    needsSocialOptions,
  );

  // Memoized derived data - Patient Information
  const patientData = useMemo(() => {
    if (!patientProfile || Object.keys(patientProfile).length === 0) {
      return [];
    }
    const nric = pick(patientProfile.NRIC, patientProfile.nric);

    // The Patient service stores 0 when no privacy level has been chosen.
    const getPrivacyLevelLabel = (level) =>
      ({ 1: 'Low', 2: 'Medium', 3: 'High' }[parseInt(level, 10)] || 'Not set');

    return [
      { label: 'First Name', value: patientProfile.firstName || '-' },
      { label: 'Last Name', value: patientProfile.lastName || '-' },
      { label: 'NRIC', value: nric ? maskNRIC(nric) : '-' },
      { label: 'DOB', value: patientProfile.dob || '-' },
      {
        label: 'Gender',
        value:
          patientProfile.gender === 'F'
            ? 'FEMALE'
            : patientProfile.gender === 'M'
            ? 'MALE'
            : '-',
      },
      { label: 'Address', value: patientProfile.address || '-' },
      { label: 'Home Number', value: patientProfile.homeNo || '-' },
      { label: 'Mobile Number', value: patientProfile.handphoneNo || '-' },
      { label: 'Temp. Address', value: patientProfile.tempAddress || '-' },
      { label: 'Start Date', value: patientProfile.startDate || '-' },
      {
        label: 'End Date',
        value:
          patientProfile.endDate != null &&
          patientProfile.endDate !== '1970-01-01T00:00:00'
            ? patientProfile.endDate
            : null,
      },
      {
        label: 'Respite Care',
        value: patientProfile.isRespiteCare ? 'YES' : 'NO',
      },
      {
        label: 'Privacy Level',
        value: getPrivacyLevelLabel(patientProfile.privacyLevel),
      },
    ];
  }, [patientProfile]);

  // Memoized derived data - Patient Preferences
  const preferenceData = useMemo(() => {
    if (!patientProfile) {
      return [];
    }
    return [
      { label: 'Preferred name', value: patientProfile.preferredName || '-' },
      {
        label: 'Preferred language',
        value: patientProfile.preferredLanguage || '-',
      },
    ];
  }, [patientProfile]);

  // Memoized derived data - Guardian Information
  const { guardianInfoData, isSecondGuardian, secondGuardianInfoData } =
    useMemo(() => {
      const result = {
        guardianInfoData: [],
        isSecondGuardian: false,
        secondGuardianInfoData: [],
      };

      if (
        guardianData?.guardian &&
        Object.keys(guardianData.guardian).length > 0
      ) {
        const g = guardianData.guardian;
        const fullName =
          [g.firstName, g.lastName].filter(Boolean).join(' ') || '-';

        result.guardianInfoData = [
          { label: 'Guardian Role', value: guardianRoleLabel(g) },
          { label: 'Guardian Name', value: fullName },
          { label: 'Preferred Name', value: g.preferredName || '-' },
          { label: 'NRIC', value: g.nric ? maskNRIC(g.nric) : '-' },
          { label: 'Relationship to patient', value: g.relationship || '-' },
          { label: 'Contact Number', value: g.contactNo || '-' },
          { label: 'Address', value: g.address || '-' },
          { label: 'Email', value: g.email || '-' },
        ];
      }

      if (
        guardianData?.additionalGuardian?.nric != null &&
        guardianData?.guardian &&
        guardianData.additionalGuardian.nric !== guardianData.guardian.nric
      ) {
        result.isSecondGuardian = true;
        const g2 = guardianData.additionalGuardian;
        const fullName =
          [g2.firstName, g2.lastName].filter(Boolean).join(' ') || '-';

        result.secondGuardianInfoData = [
          { label: 'Guardian Role', value: guardianRoleLabel(g2) },
          { label: 'Guardian Name', value: fullName },
          { label: 'Preferred Name', value: g2.preferredName || '-' },
          { label: 'NRIC', value: g2.nric ? maskNRIC(g2.nric) : '-' },
          { label: 'Relationship to patient', value: g2.relationship || '-' },
          { label: 'Contact Number', value: g2.contactNo || '-' },
          { label: 'Address', value: g2.address || '-' },
          { label: 'Email', value: g2.email || '-' },
        ];
      }

      return result;
    }, [guardianData]);

  // Memoized derived data - Social History
  const { socialHistoryInfo, isSocialHistoryEmpty } = useMemo(() => {
    // null means error - don't show anything (hide section content)
    if (socialHistoryData === null) {
      return { socialHistoryInfo: [], isSocialHistoryEmpty: true };
    }

    const src = Array.isArray(socialHistoryData)
      ? socialHistoryData[0]
      : socialHistoryData;
    const isEmpty = !src || Object.keys(src).length === 0;

    if (isEmpty) {
      // Empty object {} means 404 not found - show message on left side
      // Note: Left side (label) may have different styling than right side (value) due to component design
      return {
        socialHistoryInfo: [{ label: 'No social history found', value: '' }],
        isSocialHistoryEmpty: true,
      };
    }

    const secondHandSmoker =
      src.secondhandSmoker ?? src.secondHandSmoker ?? src.SecondhandSmoker;
    const liveWithDesc =
      src.liveWithDescription ??
      src.LiveWithDescription ??
      optionLabelById(
        liveWithOptions,
        src.liveWithListId ?? src.LiveWithListId,
      );
    const educationDesc =
      src.educationDescription ??
      src.EducationDescription ??
      optionLabelById(
        educationOptions,
        src.educationListId ?? src.EducationListId,
      );
    const occupationDesc =
      src.occupationDescription ??
      src.OccupationDescription ??
      optionLabelById(
        occupationOptions,
        src.occupationListId ?? src.OccupationListId,
      );
    const religionDesc =
      src.religionDescription ??
      src.ReligionDescription ??
      optionLabelById(
        religionOptions,
        src.religionListId ?? src.ReligionListId,
      );
    const petDesc =
      src.petDescription ??
      src.PetDescription ??
      optionLabelById(petOptions, src.petListId ?? src.PetListId);
    const dietDesc =
      src.dietDescription ??
      src.DietDescription ??
      optionLabelById(dietOptions, src.dietListId ?? src.DietListId);

    return {
      isSocialHistoryEmpty: false,
      socialHistoryInfo: [
        { label: 'Live with', value: liveWithDesc || '-' },
        { label: 'Education', value: educationDesc || '-' },
        { label: 'Occupation', value: occupationDesc || '-' },
        { label: 'Religion', value: religionDesc || '-' },
        { label: 'Pet', value: petDesc || '-' },
        { label: 'Diet', value: dietDesc || '-' },
        {
          label: 'Exercise',
          value: triStateLabel(src.exercise ?? src.Exercise),
        },
        {
          label: 'Sexually active',
          value: triStateLabel(src.sexuallyActive ?? src.SexuallyActive),
        },
        { label: 'Drug use', value: triStateLabel(src.drugUse ?? src.DrugUse) },
        {
          label: 'Caffeine use',
          value: triStateLabel(src.caffeineUse ?? src.CaffeineUse),
        },
        {
          label: 'Alcohol use',
          value: triStateLabel(src.alcoholUse ?? src.AlcoholUse),
        },
        {
          label: 'Tobacco use',
          value: triStateLabel(src.tobaccoUse ?? src.TobaccoUse),
        },
        { label: 'Secondhand smoker', value: triStateLabel(secondHandSmoker) },
      ].filter(({ label }) => socialHistoryVisibleLabels(src).includes(label)),
    };
  }, [
    socialHistoryData,
    liveWithOptions,
    educationOptions,
    occupationOptions,
    religionOptions,
    petOptions,
    dietOptions,
  ]);

  // Memoized sections array
  const sections = useMemo(
    () => [
      { title: 'Patient Information', content: patientData },
      { title: 'Patient Preferences', content: preferenceData },
      { title: 'Guardian(s) Information', content: guardianInfoData },
      { title: 'Social History', content: socialHistoryInfo },
    ],
    [patientData, preferenceData, guardianInfoData, socialHistoryInfo],
  );

  const patientInformationOpen = activeSections.includes(0);
  // Retrieve reveal-only data when the patient-information section is opened.
  useEffect(() => {
    if (!patientInformationOpen) {
      return;
    }
    let active = true;
    setUnMaskedPatientNRIC({ patientId: null, value: '' });
    requestDeadline(
      patientApi.readPatientV1(patientID, { require_auth: true, mask: false }),
    )
      .then((response) => {
        if (active && response?.ok) {
          const patient = response.data?.data ?? response.data;
          const returnedId =
            patient?.patientID ?? patient?.patientId ?? patient?.id;
          if (String(returnedId) === String(patientID)) {
            const value = String(patient.nric || patient.NRIC || '');
            // A value that is still masked is not a full NRIC: keep reveal disabled.
            // TODO(next PEAR team, backend): see patientFieldPolicy.js; some staging
            // patients have a masked NRIC stored as their real NRIC.
            setUnMaskedPatientNRIC({
              patientId: String(patientID),
              value: /\*/.test(value) ? '' : value,
            });
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [patientID, patientInformationOpen]);

  // Memoized navigation handlers
  const handlePatientInfoOnPress = useCallback(() => {
    navigation.push(routes.EDIT_PATIENT_INFO, {
      patientProfile: patientProfile,
    });
  }, [navigation, patientProfile]);

  const handlePatientPrefOnPress = useCallback(() => {
    navigation.push(routes.EDIT_PATIENT_PREFERENCES, {
      patientProfile: patientProfile,
    });
  }, [navigation, patientProfile]);

  const handlePatientGuardianOnPress = useCallback(() => {
    if (hasEditableGuardian(guardianData?.guardian)) {
      navigation.push(routes.EDIT_PATIENT_GUARDIAN, {
        guardianProfile: guardianData.guardian,
        patientID:
          patientProfile?.patientID ||
          patientProfile?.patientId ||
          patientProfile?.PatientID,
      });
    }
  }, [navigation, guardianData, patientProfile]);

  const handlePatientSecondGuardianOnPress = useCallback(() => {
    if (hasEditableGuardian(guardianData?.additionalGuardian)) {
      navigation.push(routes.EDIT_PATIENT_GUARDIAN, {
        guardianProfile: guardianData.additionalGuardian,
        patientID:
          patientProfile?.patientID ||
          patientProfile?.patientId ||
          patientProfile?.PatientID,
      });
    }
  }, [navigation, guardianData, patientProfile]);

  const handlePatientSocialHistOnPress = useCallback(() => {
    const src = Array.isArray(socialHistoryData)
      ? socialHistoryData[0]
      : socialHistoryData;

    if (!src || Object.keys(src).length === 0) {
      navigation.push(routes.EDIT_PATIENT_SOCIALHIST, {
        socialHistory: {},
        patientID: patientID,
      });
      return;
    }

    const decoded = {
      ...(src || {}),
      visibleSocialHistoryFields: socialHistoryVisibleLabels(src),
      liveWithDescription:
        src?.liveWithDescription ??
        src?.LiveWithDescription ??
        optionLabelById(
          liveWithOptions,
          src?.liveWithListId ?? src?.LiveWithListId,
        ) ??
        '',
      educationDescription:
        src?.educationDescription ??
        src?.EducationDescription ??
        optionLabelById(
          educationOptions,
          src?.educationListId ?? src?.EducationListId,
        ) ??
        '',
      occupationDescription:
        src?.occupationDescription ??
        src?.OccupationDescription ??
        optionLabelById(
          occupationOptions,
          src?.occupationListId ?? src?.OccupationListId,
        ) ??
        '',
      religionDescription:
        src?.religionDescription ??
        src?.ReligionDescription ??
        optionLabelById(
          religionOptions,
          src?.religionListId ?? src?.ReligionListId,
        ) ??
        '',
      petDescription:
        src?.petDescription ??
        src?.PetDescription ??
        optionLabelById(petOptions, src?.petListId ?? src?.PetListId) ??
        '',
      dietDescription:
        src?.dietDescription ??
        src?.DietDescription ??
        optionLabelById(dietOptions, src?.dietListId ?? src?.DietListId) ??
        '',
      secondhandSmoker:
        src?.secondhandSmoker ??
        src?.secondHandSmoker ??
        src?.SecondhandSmoker ??
        null,
    };

    navigation.push(routes.EDIT_PATIENT_SOCIALHIST, {
      socialHistory: decoded,
      patientID: patientID,
    });
  }, [
    navigation,
    socialHistoryData,
    patientID,
    liveWithOptions,
    educationOptions,
    occupationOptions,
    religionOptions,
    petOptions,
    dietOptions,
  ]);

  const handleOnPress = useCallback(
    (title) => {
      switch (title) {
        case 'Patient Information':
          return handlePatientInfoOnPress;
        case 'Patient Preferences':
          return handlePatientPrefOnPress;
        case 'Guardian(s) Information':
          return hasEditableGuardian(guardianData?.guardian)
            ? handlePatientGuardianOnPress
            : null;
        case 'Guardian 2':
          return hasEditableGuardian(guardianData?.additionalGuardian)
            ? handlePatientSecondGuardianOnPress
            : null;
        case 'Social History':
          return canWriteSocialHistory ? handlePatientSocialHistOnPress : null;
        default:
          return null;
      }
    },
    [
      guardianData,
      handlePatientInfoOnPress,
      handlePatientPrefOnPress,
      handlePatientGuardianOnPress,
      handlePatientSecondGuardianOnPress,
      handlePatientSocialHistOnPress,
      canWriteSocialHistory,
    ],
  );

  const handleOnChange = useCallback(
    (newSections) => {
      // Preserve the reader's position when expanding or collapsing a section.
      if (controlledSections === undefined) setOwnSections(newSections);
      onActiveSectionsChange?.(newSections);
    },
    [controlledSections, onActiveSectionsChange],
  );

  const getUnmaskedNRIC = useCallback(
    (title) => {
      switch (title) {
        case 'Patient Information':
          return unMaskedPatientNRIC.patientId === String(patientID)
            ? unMaskedPatientNRIC.value
            : '';
        case 'Guardian(s) Information':
          return guardianData?.guardian?.nric || '';
        case 'Guardian 2':
          return guardianData?.additionalGuardian?.nric || '';
        default:
          return null;
      }
    },
    [unMaskedPatientNRIC, guardianData, patientID],
  );

  // Memoized render functions
  const renderContent = useCallback(
    (section) => {
      const loading =
        section.title === 'Guardian(s) Information'
          ? guardianLoading
          : section.title === 'Social History'
          ? socialHistoryLoading
          : false;
      const error =
        section.title === 'Guardian(s) Information'
          ? guardianError
          : section.title === 'Social History'
          ? socialHistoryError
          : null;
      if (loading || error) {
        return (
          <View style={styles.accordBody}>
            <Text
              style={styles.status}
              accessibilityRole={error ? 'alert' : undefined}
            >
              {loading ? `Loading ${section.title.toLowerCase()}...` : error}
            </Text>
            {error && onRetry ? (
              <Button onPress={onRetry}>Try Again</Button>
            ) : null}
          </View>
        );
      }
      return (
        <View
          testID={`accordion_${section.title.replace(/\s+/g, '_')}_content`}
          style={styles.accordBody}
        >
          <InformationCard
            key={`${patientID}-${section.title}-${activeSections.join(',')}`}
            title={
              section.title === 'Guardian(s) Information' ? null : section.title
            }
            subtitle={
              section.title === 'Guardian(s) Information'
                ? isSecondGuardian
                  ? 'Guardian 1'
                  : 'Guardian'
                : null
            }
            displayData={section.content}
            handleOnPress={handleOnPress(section.title)}
            unMaskedNRIC={getUnmaskedNRIC(section.title)}
            buttonTitle={
              section.title === 'Social History' && isSocialHistoryEmpty
                ? 'ADD'
                : null
            }
          />
          {section.title === 'Guardian(s) Information' && isSecondGuardian ? (
            <InformationCard
              key={`${patientID}-Guardian2-${activeSections.join(',')}`}
              title={null}
              subtitle={'Guardian 2'}
              displayData={secondGuardianInfoData}
              handleOnPress={handleOnPress('Guardian 2')}
              unMaskedNRIC={getUnmaskedNRIC('Guardian 2')}
            />
          ) : null}
        </View>
      );
    },
    [
      guardianLoading,
      guardianError,
      socialHistoryLoading,
      socialHistoryError,
      onRetry,
      isSecondGuardian,
      isSocialHistoryEmpty,
      secondGuardianInfoData,
      handleOnPress,
      getUnmaskedNRIC,
      patientID,
      activeSections,
    ],
  );

  const list = (
    <PatientAboutList
      titles={sections.map((section) => section.title)}
      activeSections={activeSections}
      onChange={handleOnChange}
    />
  );

  const panels = sections.map((section, index) => {
    const expanded = activeSections.includes(index);
    return (
      /* Async responses must grow naturally, without a cached animation height. */
      <View
        key={section.title}
        testID={`accordion_section_${index}`}
        style={expanded ? undefined : styles.collapsedContent}
        accessibilityElementsHidden={!expanded}
        importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
      >
        <TouchableOpacity
          style={styles.backLink}
          onPress={() => handleOnChange([])}
          accessibilityRole="button"
          accessibilityLabel="Back to overview"
          testID={`accordion_section_${index}_back`}
        >
          <MaterialIcons
            name="chevron-left"
            size={24}
            color={palette.primaryStrong}
          />
          <Text style={styles.backText}>Back to overview</Text>
        </TouchableOpacity>
        {renderContent(section)}
      </View>
    );
  });

  return (
    <View>
      {showList ? list : null}
      {panels}
    </View>
  );
}

const styles = StyleSheet.create({
  collapsedContent: {
    display: 'none',
  },
  accordBody: {
    paddingVertical: 4,
  },
  status: {
    fontFamily: fonts.regular,
    fontSize: 17,
    color: palette.text3,
    marginBottom: 12,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: 44,
    marginBottom: 8,
  },
  backText: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    color: palette.primaryStrong,
    marginLeft: 4,
  },
});

export default PatientInformationAccordion;
