import React, { useContext, useMemo, useState } from 'react';
import {
  orderActivityPreferences,
  recommendationFor,
} from 'app/utility/activityDisplayOrder';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  View,
} from 'react-native';
import { Box, Text } from 'native-base';
import { useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import activityApi from 'app/api/activity';
import usePatientActivityData from 'app/hooks/usePatientActivityData';
import AuthContext from 'app/auth/context';
import ActivityIndicator from 'app/components/ActivityIndicator';
import AddActivityExclusionModal from 'app/components/AddActivityExclusionModal';
import ProfileNameButton from 'app/components/ProfileNameButton';
import colors from 'app/config/colors';
import routes from 'app/navigation/routes';
import { patientProfileLines } from 'app/utility/patientHeader';
import { exclusionLifecycle } from 'app/utility/exclusionLifecycle';
import { exclusionBlockedIds } from 'app/utility/exclusionEligibility';

const MEDIUM = colors.grey;
const LIGHT = colors.grey_lighter;

const preferenceLabel = (isLike) => {
  const n = Number(isLike);
  if (n === 1) {
    return 'Like';
  }
  if (n === -1) {
    return 'Dislike';
  }
  return 'Neutral';
};

const statusChip = (kind) => {
  if (kind === 'like' || kind === 'recommend') {
    return { bg: colors.green_lightest, fg: colors.black_darker };
  }
  if (kind === 'dislike' || kind === 'not-recommend') {
    return { bg: colors.pink_lightest, fg: colors.black_darker };
  }
  if (kind === 'exclude') {
    return { bg: colors.purple_lightest, fg: colors.black_darker };
  }
  return { bg: colors.grey_lightest, fg: colors.black_darker };
};

const preferenceChip = (isLike) => {
  const n = Number(isLike);
  if (n === 1) {
    return statusChip('like');
  }
  if (n === -1) {
    return statusChip('dislike');
  }
  return statusChip('neutral');
};

const recommendationChip = (value) => {
  const n = Number(value);
  if (n === 1) {
    return statusChip('recommend');
  }
  if (n === -1) {
    return statusChip('not-recommend');
  }
  return statusChip('neutral');
};

function SectionHeader({ title, count }) {
  return (
    <Box
      mt={4}
      mb={2}
      flexDirection="row"
      alignItems="center"
      justifyContent="space-between"
    >
      <Text fontSize="lg" fontWeight="700" color={colors.black}>
        {title}
      </Text>
      <Text fontSize="sm" color={MEDIUM}>
        {count}
      </Text>
    </Box>
  );
}

function EmptyRow({ message }) {
  return (
    <Box
      bg="white"
      borderRadius={12}
      borderWidth={1}
      borderColor={LIGHT}
      px={4}
      py={3}
      mb={2}
    >
      <Text color={colors.black}>{message}</Text>
    </Box>
  );
}

function ListRow({
  title,
  subtitle,
  badge,
  badgeBg,
  badgeFg,
  onPress,
  testID,
  actionLabel,
  children,
}) {
  const chip = {
    bg: badgeBg || colors.grey_lightest,
    fg: badgeFg || colors.black_darker,
  };
  const row = (
    <Box
      bg={colors.white}
      borderRadius={12}
      borderWidth={1}
      borderColor={LIGHT}
      px={4}
      py={3}
      mb={2}
      style={styles.activityRow}
      justifyContent="center"
    >
      <Box
        flexDirection="row"
        alignItems="center"
        justifyContent="space-between"
      >
        <Box flex={1} pr={3}>
          <Text fontSize="md" fontWeight="600" color={colors.black}>
            {title || 'Activity'}
          </Text>
          {!!subtitle && (
            <Text fontSize="sm" color={colors.black} mt={1}>
              {subtitle}
            </Text>
          )}
          {children}
        </Box>
        {!!actionLabel && (
          <Text color={colors.black} fontWeight="700" mr={3}>
            {actionLabel}
          </Text>
        )}
        {!!badge && (
          <Box px={3} py={1} borderRadius={999} bg={chip.bg}>
            <Text fontSize="xs" fontWeight="700" color={chip.fg}>
              {badge}
            </Text>
          </Box>
        )}
      </Box>
    </Box>
  );

  if (!onPress) {
    return row;
  }
  return (
    <TouchableOpacity testID={testID} onPress={onPress} activeOpacity={0.85}>
      {row}
    </TouchableOpacity>
  );
}

// Small grey label followed by its value, used under a row title instead of
// "a | b" text.
function MetaLine({ label, children }) {
  return (
    <View style={styles.metaLine}>
      <Text
        fontSize="xs"
        fontWeight="600"
        color={MEDIUM}
        style={styles.metaLabel}
      >
        {label}
      </Text>
      {children}
    </View>
  );
}

function Pill({ label, chip }) {
  return (
    <Box px={2} py={0.5} borderRadius={999} bg={chip.bg}>
      <Text fontSize="xs" fontWeight="700" color={chip.fg}>
        {label}
      </Text>
    </Box>
  );
}

function PatientActivityOverviewScreen(props) {
  let { patientID, patientId } = props.route.params || {};
  if (patientId) {
    patientID = patientId;
  }

  const navigation = useNavigation();
  const { user } = useContext(AuthContext) || {};
  const roleName = (user?.roleName || user?.role || '').toUpperCase();
  const isSupervisor = roleName === 'SUPERVISOR';
  const canManagePreferences = isSupervisor || roleName === 'CAREGIVER';

  const {
    isLoading,
    patientData,
    preferences,
    recommendations,
    exclusions,
    errors,
    refresh: loadData,
  } = usePatientActivityData(patientID);
  const [showExclusionModal, setShowExclusionModal] = useState(false);
  const [exclusionModalMode, setExclusionModalMode] = useState('add');
  const [editingExclusion, setEditingExclusion] = useState(null);

  const onRefresh = () => {
    loadData();
  };

  const handleExclusionSubmit = async (values) => {
    const payload = {
      id: values.id,
      centreActivityID: values.centreActivityID,
      patientID,
      exclusionRemarks: values.exclusionRemarks,
      startDate: values.startDate,
      endDate: values.endDate,
    };
    const result =
      exclusionModalMode === 'edit' && values.id
        ? await activityApi.updateActivityExclusion(payload)
        : await activityApi.createActivityExclusion(payload);

    if (!result?.ok) {
      Alert.alert(
        'Could not save exclusion',
        result?.data?.detail ||
          result?.data?.message ||
          result?.problem ||
          `Request failed (${result?.status || 'unknown'}).`,
      );
      return;
    }

    setShowExclusionModal(false);
    setEditingExclusion(null);
    loadData();
  };

  const profileLines = patientProfileLines(patientData);
  let blockedActivityIds = [];
  let eligibilityUnavailable = errors.some((section) =>
    ['preferences', 'recommendations', 'exclusions'].includes(section),
  );
  try {
    blockedActivityIds = exclusionBlockedIds({
      preferences,
      recommendations,
      exclusions,
    });
  } catch {
    eligibilityUnavailable = true;
  }

  const [preferenceQuery, setPreferenceQuery] = useState('');
  const [preferenceFilter, setPreferenceFilter] = useState('all');
  const [preferenceSort, setPreferenceSort] = useState('priority');
  const orderedPreferences = useMemo(
    () =>
      orderActivityPreferences(preferences, recommendations, {
        query: preferenceQuery,
        filter: preferenceFilter,
        sort: preferenceSort,
      }),
    [
      preferences,
      recommendations,
      preferenceQuery,
      preferenceFilter,
      preferenceSort,
    ],
  );

  if (isLoading) {
    return <ActivityIndicator visible />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={isLoading} onRefresh={onRefresh} />
      }
    >
      <ProfileNameButton
        testID={`activity_overview_screen_${patientID}_profileNameButton`}
        profileLineOne={profileLines.line1}
        profileLineTwo={profileLines.line2}
        profilePicture={patientData.profilePicture}
        isPatient
        isVertical={false}
        size={72}
        contentStyle={styles.profileContent}
        textContainerStyle={styles.profileText}
        handleOnPress={() =>
          navigation.navigate(routes.PATIENT_PROFILE, { id: patientID })
        }
      />

      <Text fontSize="sm" color={MEDIUM} mt={1} mb={1}>
        Activity preferences, doctor recommendations and exclusions for this
        patient. Caregivers can update preferences. Supervisors can also add
        exclusions.
      </Text>

      {errors.length > 0 && (
        <Box bg="#fff3e0" borderRadius={10} px={3} py={2} mt={2}>
          <Text color="#e65100">
            Some sections could not be loaded: {errors.join(', ')}. Pull to
            refresh.
          </Text>
        </Box>
      )}

      <View style={styles.actionRow}>
        {isSupervisor && (
          <TouchableOpacity
            style={styles.manageButton}
            testID={`patient_adhoc_${patientID}`}
            onPress={() =>
              navigation.navigate(routes.PATIENT_ADHOC, {
                patientID,
                patientName:
                  patientData?.fullName ||
                  profileLines.line2 ||
                  profileLines.line1,
              })
            }
          >
            <Text color="white" fontWeight="700" style={styles.buttonLabel}>
              Current-week ad hoc changes
            </Text>
          </TouchableOpacity>
        )}

        {canManagePreferences && (
          <TouchableOpacity
            style={styles.manageButton}
            onPress={() =>
              navigation.navigate(routes.ACTIVITY_PREFERENCE, {
                patientID,
                patientId: patientID,
                patientProfile: patientData,
              })
            }
            testID={`activity_overview_manage_prefs_${patientID}`}
          >
            <MaterialCommunityIcons name="pencil" size={20} color="white" />
            <Text
              color="white"
              fontWeight="700"
              ml={2}
              style={styles.buttonLabel}
            >
              Manage Preferences
            </Text>
          </TouchableOpacity>
        )}

        {isSupervisor && (
          <TouchableOpacity
            style={styles.manageButton}
            onPress={() => {
              setEditingExclusion(null);
              setExclusionModalMode('add');
              setShowExclusionModal(true);
            }}
            testID={`activity_overview_add_exclusion_${patientID}`}
          >
            <MaterialCommunityIcons name="plus" size={20} color="white" />
            <Text
              color="white"
              fontWeight="700"
              ml={2}
              style={styles.buttonLabel}
            >
              Add Exclusion
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <SectionHeader title="Preferences" count={orderedPreferences.length} />
      <TextInput
        accessibilityLabel="Search activity preferences"
        placeholder="Search activity name"
        value={preferenceQuery}
        onChangeText={setPreferenceQuery}
        style={styles.preferenceSearch}
      />
      <View style={styles.chipRow}>
        <TouchableOpacity
          style={styles.chipButton}
          onPress={() =>
            setPreferenceSort((value) =>
              value === 'priority' ? 'name' : 'priority',
            )
          }
        >
          <Text color="white" fontSize="sm">
            Sort:{' '}
            {preferenceSort === 'priority'
              ? 'Liked / recommended first'
              : 'Activity name'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.chipButton}
          onPress={() =>
            setPreferenceFilter((value) =>
              value === 'all'
                ? 'liked'
                : value === 'liked'
                ? 'recommended'
                : 'all',
            )
          }
        >
          <Text color="white" fontSize="sm">
            Show:{' '}
            {preferenceFilter === 'all'
              ? 'All activities'
              : preferenceFilter === 'liked'
              ? 'Liked activities'
              : 'Recommended activities'}
          </Text>
        </TouchableOpacity>
      </View>
      {orderedPreferences.length === 0 ? (
        <EmptyRow
          message={
            errors.includes('preferences')
              ? 'Could not load preferences. Pull to refresh.'
              : preferenceQuery || preferenceFilter !== 'all'
              ? 'No activities match this search or filter.'
              : 'No named centre activities to show.'
          }
        />
      ) : (
        orderedPreferences.map((item) => {
          const recommendation = recommendationFor(item, recommendations);
          return (
            <ListRow
              key={`pref-${
                item.centreActivityPreferenceID ||
                item.CentreActivityPreferenceID ||
                item.centreActivityID
              }`}
              title={item.activityTitle}
              badge={preferenceLabel(item.isLike)}
              badgeBg={preferenceChip(item.isLike).bg}
              badgeFg={preferenceChip(item.isLike).fg}
            >
              {recommendation?.doctorRecommendationLabel ? (
                <MetaLine label="Doctor">
                  <Pill
                    label={recommendation.doctorRecommendationLabel}
                    chip={recommendationChip(
                      recommendation.doctorRecommendation,
                    )}
                  />
                </MetaLine>
              ) : (
                <Text fontSize="xs" color={MEDIUM} mt={1}>
                  No doctor recommendation
                </Text>
              )}
            </ListRow>
          );
        })
      )}

      <SectionHeader
        title="Doctor Recommendations"
        count={recommendations.length}
      />
      {recommendations.length === 0 ? (
        <EmptyRow
          message={
            errors.includes('recommendations')
              ? 'Could not load doctor recommendations. Pull to refresh.'
              : 'No doctor recommendations for this patient.'
          }
        />
      ) : (
        recommendations.map((item) => (
          <ListRow
            key={`rec-${item.id}`}
            title={item.activityTitle}
            subtitle={item.doctorRemarks || undefined}
            badge={item.doctorRecommendationLabel}
            badgeBg={recommendationChip(item.doctorRecommendation).bg}
            badgeFg={recommendationChip(item.doctorRecommendation).fg}
          />
        ))
      )}

      <SectionHeader title="Exclusions" count={exclusions.length} />
      {exclusions.length === 0 ? (
        <EmptyRow
          message={
            errors.includes('exclusions')
              ? 'Could not load exclusions. Pull to refresh.'
              : 'No activity exclusions for this patient.'
          }
        />
      ) : (
        exclusions.map((item) => (
          <ListRow
            key={`excl-${item.id}`}
            title={item.activityTitle}
            subtitle={item.exclusionRemarks || undefined}
            badge={exclusionLifecycle(item)}
            badgeBg={
              statusChip(
                exclusionLifecycle(item).startsWith('Active')
                  ? 'exclude'
                  : 'neutral',
              ).bg
            }
            badgeFg={statusChip('exclude').fg}
            testID={`activity_overview_exclusion_${item.id}`}
            actionLabel={isSupervisor ? 'EDIT' : undefined}
            onPress={
              isSupervisor
                ? () => {
                    setEditingExclusion(item);
                    setExclusionModalMode('edit');
                    setShowExclusionModal(true);
                  }
                : undefined
            }
          >
            <MetaLine label="Period">
              <Text fontSize="sm" color={colors.black_darker}>
                {item.startDate
                  ? `${String(item.startDate).slice(0, 10)} – ${
                      item.endDate
                        ? String(item.endDate).slice(0, 10)
                        : 'ongoing'
                    }`
                  : item.endDate
                  ? `Until ${String(item.endDate).slice(0, 10)}`
                  : 'Ongoing'}
              </Text>
            </MetaLine>
          </ListRow>
        ))
      )}

      <Box mt={4} mb={8}>
        <Text fontSize="sm" color={colors.black}>
          Recommendations stay read-only on mobile (doctor-managed on web).
          Caregivers can update preferences. Supervisors can add or edit dated
          exclusions here. Creating centre activities and generating schedules
          stay on Config.
        </Text>
      </Box>

      <AddActivityExclusionModal
        testID={`activity_overview_exclusion_modal_${patientID}`}
        showModal={showExclusionModal}
        modalMode={exclusionModalMode}
        existingExclusion={editingExclusion}
        excludedActivityIds={blockedActivityIds}
        rulesUnavailable={eligibilityUnavailable}
        onClose={() => {
          setShowExclusionModal(false);
          setEditingExclusion(null);
        }}
        onSubmit={handleExclusionSubmit}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  activityRow: {
    minHeight: 64,
  },
  metaLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 6,
  },
  metaLabel: {
    marginRight: 8,
  },
  preferenceSearch: {
    borderWidth: 1,
    borderColor: colors.grey_lighter,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  container: {
    flex: 1,
    backgroundColor: colors.grey_lightest,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    marginBottom: 8,
  },
  chipButton: {
    backgroundColor: colors.green,
    borderRadius: 20,
    minHeight: 36,
    paddingHorizontal: 14,
    marginRight: 8,
    marginTop: 4,
    justifyContent: 'center',
  },
  profileContent: {
    paddingTop: 4,
    paddingBottom: 8,
  },
  profileText: {
    flex: 1,
    marginLeft: 16,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    marginTop: 4,
  },
  manageButton: {
    flexGrow: 1,
    marginHorizontal: 6,
    marginTop: 8,
    backgroundColor: colors.green,
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    flexShrink: 1,
    textAlign: 'center',
  },
});

export default PatientActivityOverviewScreen;
