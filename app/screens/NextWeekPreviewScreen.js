import React, { useCallback, useContext, useState } from 'react';
import {
  FlatList,
  ScrollView,
  Text,
  View,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AuthContext from 'app/auth/context';
import { getNextWeekPreview } from 'app/api/careReads';
import { previewResult, reportedTime } from 'app/utility/careReadResults';
import { currentUserId } from 'app/utility/medicationAdminister';
import useCareRead from 'app/hooks/useCareRead';
import AppButton from 'app/components/AppButton';
import ActivityIndicator from 'app/components/ActivityIndicator';
import colors from 'app/config/colors';
import typography from 'app/config/typography';
import layout from 'app/config/layout';
import { formatDate } from 'app/utility/miscFunctions';
import RenderErrorBoundary from 'app/components/RenderErrorBoundary';

const isValidDate = (value) =>
  value instanceof Date && !Number.isNaN(value.getTime());
// Activity and medication times arrive as Date objects; show them as HH:mm.
const hhmm = (value) =>
  isValidDate(value) ? value.toTimeString().slice(0, 5) : '';
const plural = (count, word, many) => `${count} ${count === 1 ? word : many}`;
const weekSummary = (days) => {
  const list = Array.isArray(days) ? days : [];
  const activities = list.reduce(
    (total, day) => total + (day.activities?.length || 0),
    0,
  );
  const activeDays = list.filter((day) => day.activities?.length).length;
  const medications = list.reduce(
    (total, day) =>
      total +
      (day.activities || []).reduce(
        (sum, activity) => sum + (activity.medications?.length || 0),
        0,
      ),
    0,
  );
  return { activities, activeDays, medications };
};
const dayLabel = (date) => (isValidDate(date) ? formatDate(date, false) : '');

export default function NextWeekPreviewScreen() {
  const { user } = useContext(AuthContext) || {};
  const permitted =
    String(user?.roleName || user?.role || '').toUpperCase() === 'SUPERVISOR';
  const [expanded, setExpanded] = useState(null);
  const load = useCallback(
    async () => previewResult(await getNextWeekPreview()),
    [],
  );
  const state = useCareRead(
    JSON.stringify([currentUserId(user), permitted]),
    load,
    permitted,
  );
  if (!permitted) {
    return (
      <Text style={styles.message}>
        Next-week preview requires Supervisor access.
      </Text>
    );
  }
  if (state.loading) {
    return <ActivityIndicator visible />;
  }
  if (state.error) {
    return (
      <View style={layout.formContent}>
        <Text accessibilityRole="alert">{state.error}</Text>
        {state.retry ? (
          <AppButton
            title="Retry preview"
            color="green"
            onPress={state.reload}
          />
        ) : null}
      </View>
    );
  }
  return (
    <FlatList
      style={layout.page}
      contentContainerStyle={layout.formContent}
      testID="next-week-preview-list"
      // SP(m) 17.21: the app closed on "View week". Android FlatList clips
      // off-screen rows by default (removeClippedSubviews), and a row that
      // suddenly grows (expanded week + nested horizontal ScrollView) is a
      // known native crash path there. Clipping is off for this short list.
      removeClippedSubviews={false}
      data={state.data.patients}
      keyExtractor={(row) => row.id}
      ListHeaderComponent={
        <View style={layout.section}>
          <Text style={styles.heading}>
            Next week: {state.data.start} to {state.data.end}
          </Text>
          <Text style={styles.message}>
            Read-only preview. This week is unchanged, and next week can still
            change before it is saved.
          </Text>
          {state.data.builtAt ? (
            <Text style={styles.meta}>
              Built {reportedTime(state.data.builtAt)}
            </Text>
          ) : null}
          <AppButton
            title="Refresh preview"
            color="green"
            onPress={state.reload}
          />
        </View>
      }
      ListEmptyComponent={
        <Text>No patient schedules are available in this preview.</Text>
      }
      renderItem={({ item }) => {
        const open = expanded === item.id;
        const summary = weekSummary(item.days);
        return (
          <View style={styles.patient}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              testID={`preview-patient-${item.id}`}
              style={styles.patientButton}
              onPress={() =>
                setExpanded((old) => (old === item.id ? null : item.id))
              }
            >
              <View style={styles.patientText}>
                <Text style={styles.patientName}>{item.name}</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summary}>
                    {summary.activities
                      ? `${plural(
                          summary.activities,
                          'activity',
                          'activities',
                        )} planned over ${plural(
                          summary.activeDays,
                          'day',
                          'days',
                        )}`
                      : 'No activities planned'}
                  </Text>
                  {summary.medications ? (
                    <View style={styles.medCountChip}>
                      <Text style={styles.medCountText}>
                        {plural(
                          summary.medications,
                          'medication',
                          'medications',
                        )}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
              <Text style={styles.toggle}>
                {open ? 'Hide week' : 'View week'}
              </Text>
              <MaterialCommunityIcons
                name={open ? 'chevron-up' : 'chevron-down'}
                size={28}
                color={colors.green}
              />
            </TouchableOpacity>
            {open ? (
              <RenderErrorBoundary
                key={item.id}
                style={styles.emptyDay}
                message="This patient's week could not be shown."
              >
              <ScrollView
                horizontal
                nestedScrollEnabled
                style={styles.week}
                contentContainerStyle={styles.weekContent}
              >
                {(item.days || []).map((day, dayIndex) => (
                  <View key={dayIndex} style={styles.dayColumn}>
                    <View style={styles.dayHeader}>
                      <Text style={styles.dayName}>{dayLabel(day.date)}</Text>
                    </View>
                    <View style={styles.dayBody}>
                      {day.activities?.length ? (
                        day.activities.map((activity, index) => (
                          <View key={index} style={styles.cell}>
                            <Text style={styles.cellTitle}>
                              {String(activity.activityTitle ?? '')}
                            </Text>
                            <Text style={styles.cellTime}>
                              {hhmm(activity.startTime)}–
                              {hhmm(activity.endTime)}
                            </Text>
                            {(activity.medications || []).map(
                              (med, medIndex) => (
                                <View key={medIndex} style={styles.medRow}>
                                  <View style={styles.medHeader}>
                                    <Text style={styles.medName}>
                                      {String(med.medName ?? '')}
                                      {med.medDosage
                                        ? ` ${String(med.medDosage)}`
                                        : ''}
                                    </Text>
                                    {hhmm(med.medTime) ? (
                                      <Text style={styles.medTime}>
                                        {hhmm(med.medTime)}
                                      </Text>
                                    ) : null}
                                  </View>
                                  {med.medNote ? (
                                    <Text style={styles.medNote}>
                                      {String(med.medNote)}
                                    </Text>
                                  ) : null}
                                </View>
                              ),
                            )}
                          </View>
                        ))
                      ) : (
                        <Text style={styles.emptyDay}>
                          No activities planned.
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </ScrollView>
              </RenderErrorBoundary>
            ) : null}
          </View>
        );
      }}
    />
  );
}
const styles = StyleSheet.create({
  heading: { ...typography.heading2, color: colors.black, marginBottom: 8 },
  message: {
    ...typography.body1,
    lineHeight: 20,
    marginBottom: 8,
    color: colors.grey,
  },
  meta: {
    ...typography.body2,
    color: colors.grey,
    lineHeight: 18,
    marginBottom: 4,
  },
  patient: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.grey_lighter,
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
  },
  patientButton: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  patientText: { flex: 1, marginRight: 12 },
  patientName: {
    ...typography.subheading1SemiBold,
    color: colors.black_darker,
    marginBottom: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  summary: {
    ...typography.body1,
    color: colors.grey,
    marginRight: 8,
    marginTop: 2,
  },
  medCountChip: {
    backgroundColor: colors.pink_lightest,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 2,
  },
  medCountText: { ...typography.body2Medium, color: colors.black_darker },
  toggle: {
    ...typography.body1SemiBold,
    color: colors.green,
    marginRight: 4,
  },
  week: {
    borderTopWidth: 1,
    borderTopColor: colors.grey_lighter,
    backgroundColor: colors.white,
  },
  weekContent: { padding: 12, alignItems: 'flex-start' },
  dayColumn: {
    width: 200,
    marginRight: 12,
    borderWidth: 1,
    borderColor: colors.grey_lighter,
    borderRadius: 8,
    overflow: 'hidden',
  },
  dayHeader: {
    backgroundColor: colors.green,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  dayName: { ...typography.subheading1SemiBold, color: colors.white },
  dayBody: { padding: 8 },
  cell: {
    backgroundColor: colors.grey_lightest,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginBottom: 8,
  },
  cellTitle: {
    ...typography.subheading1SemiBold,
    color: colors.black_darker,
    textAlign: 'center',
  },
  cellTime: {
    ...typography.body1,
    color: colors.black_darker,
    textAlign: 'center',
    marginTop: 4,
  },
  medRow: {
    backgroundColor: colors.pink_lightest,
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginTop: 8,
  },
  medHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  medName: {
    ...typography.body1SemiBold,
    color: colors.black_darker,
    flex: 1,
    marginRight: 6,
  },
  medTime: { ...typography.body1Medium, color: colors.black_darker },
  medNote: { ...typography.body2, color: colors.black, marginTop: 2 },
  emptyDay: {
    ...typography.body1,
    color: colors.grey,
    textAlign: 'center',
    paddingVertical: 12,
  },
});
