// Time-scaled Patient Schedules timeline (CLAUDE.md "Timeline").
// - Sticky time ruler that follows the horizontal scroll.
// - Patient column pinned on the left with an initials avatar.
// - Blocks positioned by start/end time; back-to-back blocks of the same
//   activity are merged; past blocks at 50%; the current block is outlined.
// - Red now-line with a time label; it stops at the last row.
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { palette, fonts, radius } from 'app/config/theme';
import Avatar from 'app/components/ui/Avatar';
import MedicationModal from 'app/components/MedicationModal';
import { activityColors } from 'app/utility/activityCategory';
import { centreDay } from 'app/utility/centreClock';
import { formatDate } from 'app/utility/miscFunctions';
import {
  activityStatus,
  centreMinuteOfDay,
  mergeAdjacentActivities,
  minuteOfDay,
  timelineRange,
  withDayWindow,
} from 'app/utility/dashboardTimeline';
import {
  displayName,
  hhmm,
  statusLabel,
  timeRangeLabel,
} from 'app/components/schedule/scheduleShared';

export const PATIENT_COLUMN_WIDTH = 124;
export const ROW_HEIGHT = 148;
const RULER_HEIGHT = 40;
const RULER_INNER_HEIGHT = RULER_HEIGHT - 2; // minus top + bottom border
const HALF_HOUR_WIDTH = 160;
const PX_PER_MIN = HALF_HOUR_WIDTH / 30;
const BLOCK_GAP = 3;

function ScheduleTimeline(
  {
    rows = [],
    favoriteIds = new Set(),
    now = new Date(),
    showCaregiver = false,
    showStartDate = false,
    onPressPatient = () => {},
    navigation,
    refreshing = false,
    onRefresh,
    emptyComponent = null,
    testID = 'dashboard_timeline',
  },
  ref,
) {
  const verticalRef = useRef(null);
  const horizontalRef = useRef(null);
  const rulerRef = useRef(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [medication, setMedication] = useState(null);

  useImperativeHandle(ref, () => ({
    scrollToTop: () => verticalRef.current?.scrollTo({ y: 0, animated: true }),
  }));

  const mergedRows = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        activities: mergeAdjacentActivities(row.activities || []),
      })),
    [rows],
  );
  // Hour of the first activity (08:00 when the day is empty).
  const activityStart = useMemo(
    () => timelineRange(mergedRows)[0],
    [mergedRows],
  );
  const [rangeStart, rangeEnd] = useMemo(
    () => withDayWindow(timelineRange(mergedRows)),
    [mergedRows],
  );
  const trackWidth = (rangeEnd - rangeStart) * PX_PER_MIN;
  const xFor = (minute) => (minute - rangeStart) * PX_PER_MIN;

  const day = mergedRows[0]?.date;
  const isToday = day && day === centreDay(now);
  const nowMinute = centreMinuteOfDay(now);
  const showNow = isToday && nowMinute >= rangeStart && nowMinute <= rangeEnd;

  // Open on the current time (a third in from the left), like the old view;
  // on other days open at the first activity rather than an empty morning.
  useEffect(() => {
    if (!viewportWidth) return;
    const target = showNow
      ? xFor(nowMinute) - viewportWidth / 3
      : xFor(activityStart);
    const x = Math.max(0, Math.min(target, trackWidth - viewportWidth));
    horizontalRef.current?.scrollTo({ x, y: 0, animated: false });
    rulerRef.current?.scrollTo({ x, y: 0, animated: false });
    // Only re-align when the day or the visible range changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewportWidth, day, rangeStart, rangeEnd, activityStart]);

  const syncRuler = (event) => {
    rulerRef.current?.scrollTo({
      x: event.nativeEvent.contentOffset.x,
      y: 0,
      animated: false,
    });
  };

  const ticks = [];
  for (let m = rangeStart; m < rangeEnd; m += 30) ticks.push(m);

  const renderBlock = (row, activity, index) => {
    const start = Math.max(minuteOfDay(activity.startTime), rangeStart);
    const end = Math.min(minuteOfDay(activity.endTime), rangeEnd);
    if (end <= start) return null;
    const status = activityStatus(activity, row.date, now);
    const tone = activityColors(activity.activityTitle);
    const hasMeds = (activity.medications || []).length > 0;
    const label = statusLabel(activity, row.date, now);
    return (
      <TouchableOpacity
        key={`${row.patientID}_${index}`}
        testID={`${testID}_block_${row.patientID}_${index}`}
        activeOpacity={hasMeds ? 0.7 : 1}
        onPress={
          hasMeds
            ? () => setMedication({ row, medications: activity.medications })
            : undefined
        }
        accessibilityRole={hasMeds ? 'button' : undefined}
        accessibilityLabel={`${activity.activityTitle}, ${timeRangeLabel(
          activity,
        )}`}
        style={[
          styles.block,
          {
            left: xFor(start) + BLOCK_GAP,
            width: (end - start) * PX_PER_MIN - BLOCK_GAP * 2,
            backgroundColor: tone.fill,
          },
          tone.dashed
            ? {
                borderColor: tone.dashed,
                borderStyle: 'dashed',
                borderWidth: 1,
              }
            : null,
          status === 'current' ? styles.blockCurrent : null,
          // Fade only blocks finished earlier today; past days stay full colour.
          status === 'past' && isToday ? styles.blockPast : null,
        ]}
      >
        <Text
          style={[styles.blockTitle, { color: tone.text }]}
          numberOfLines={2}
        >
          {activity.activityTitle}
        </Text>
        <Text
          style={[styles.blockMeta, { color: tone.text }]}
          numberOfLines={1}
        >
          {timeRangeLabel(activity)}
          {label ? ` · ${label}` : ''}
        </Text>
        {hasMeds ? (
          <View style={styles.medRow}>
            <MaterialCommunityIcons name="pill" size={16} color={tone.text} />
            <Text
              style={[styles.medText, { color: tone.text }]}
              numberOfLines={1}
            >
              {activity.medications.length === 1
                ? 'Medication'
                : `${activity.medications.length} medications`}
            </Text>
          </View>
        ) : null}
      </TouchableOpacity>
    );
  };

  const renderPatientCell = (row) => {
    const name = displayName(row);
    const fav = favoriteIds.has(String(row.patientID));
    return (
      <TouchableOpacity
        key={`p_${row.patientID}`}
        style={styles.patientCell}
        onPress={() => onPressPatient(row.patientID)}
        accessibilityRole="button"
        accessibilityLabel={`Open profile of ${name}`}
        testID={`${testID}_patient_${row.patientID}`}
      >
        <Avatar name={name} uri={row.patientImage || undefined} size={48} />
        <Text style={styles.patientName} numberOfLines={2}>
          {name}
          {fav ? ' ★' : ''}
        </Text>
        {showCaregiver && row.patientCaregiverName ? (
          <Text style={styles.patientMeta} numberOfLines={1}>
            {row.patientCaregiverName}
          </Text>
        ) : null}
        {showStartDate && row.patientStartDate ? (
          <Text style={styles.patientMeta} numberOfLines={1}>
            Start {formatDate(new Date(row.patientStartDate), true)}
          </Text>
        ) : null}
      </TouchableOpacity>
    );
  };

  // ScrollView's sticky header replaces the sticky child's own style, so the
  // ruler row sits inside a plain wrapper to keep its row layout and height.
  const ruler = (
    <View>
      <View style={styles.ruler}>
        <View style={styles.rulerLabelCell}>
          <Text style={styles.rulerText}>Patient</Text>
        </View>
        <ScrollView
          ref={rulerRef}
          horizontal
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          style={styles.flex}
        >
          {/* Same inner height as the "Patient" cell (ruler minus its top and
              bottom borders), with each time centred like that label. */}
          <View style={{ width: trackWidth, height: RULER_INNER_HEIGHT }}>
            {ticks.map((m) => (
              <View key={m} style={[styles.tick, { left: xFor(m) }]}>
                <Text style={styles.rulerText}>{hhmm(m)}</Text>
              </View>
            ))}
            {showNow ? (
              <View
                style={[styles.nowLabel, { left: xFor(nowMinute) - 22 }]}
                testID={`${testID}_now_label`}
              >
                <Text style={styles.nowLabelText}>{hhmm(nowMinute)}</Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </View>
    </View>
  );

  return (
    <View style={styles.flex} testID={testID}>
      <ScrollView
        ref={verticalRef}
        stickyHeaderIndices={[0]}
        contentContainerStyle={styles.verticalContent}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          ) : undefined
        }
      >
        {ruler}
        {mergedRows.length === 0 ? (
          emptyComponent
        ) : (
          <View style={styles.body}>
            <View style={styles.patientColumn}>
              {mergedRows.map(renderPatientCell)}
            </View>
            <ScrollView
              ref={horizontalRef}
              horizontal
              onScroll={syncRuler}
              scrollEventThrottle={16}
              showsHorizontalScrollIndicator={false}
              style={styles.flex}
              onLayout={(e) => setViewportWidth(e.nativeEvent.layout.width)}
            >
              <View style={{ width: trackWidth }}>
                {mergedRows.map((row) => (
                  <View
                    key={`r_${row.patientID}`}
                    style={styles.track}
                    testID={`${testID}_row_${row.patientID}`}
                  >
                    {row.activities.length === 0 ? (
                      <Text
                        style={[
                          styles.noActivities,
                          // Show where the timeline opens, not at 08:00.
                          { left: xFor(showNow ? rangeStart : activityStart) },
                        ]}
                      >
                        No activities scheduled
                      </Text>
                    ) : null}
                    {row.activities.map((a, i) => renderBlock(row, a, i))}
                  </View>
                ))}
                {showNow ? (
                  <View
                    pointerEvents="none"
                    testID="dashboard_current_time"
                    style={[styles.nowLine, { left: xFor(nowMinute) }]}
                  />
                ) : null}
              </View>
            </ScrollView>
          </View>
        )}
      </ScrollView>
      <MedicationModal
        isModalVisible={!!medication}
        setIsModalVisible={(visible) => {
          if (!visible) setMedication(null);
        }}
        medications={medication?.medications || []}
        patientName={medication?.row.patientName}
        patientID={medication?.row.patientID}
        date={medication?.row.date}
        navigation={navigation}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  verticalContent: { paddingBottom: 160 },
  ruler: {
    flexDirection: 'row',
    height: RULER_HEIGHT,
    backgroundColor: palette.background,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: palette.borderField,
  },
  // Patient column header, centred over the names, with the column divider.
  rulerLabelCell: {
    width: PATIENT_COLUMN_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderColor: palette.borderField,
  },
  rulerText: { fontFamily: fonts.medium, fontSize: 15, color: palette.text2 },
  tick: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    paddingLeft: 6, // keep the first time off the column divider
  },
  nowLabel: {
    position: 'absolute',
    bottom: -9,
    width: 44,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: palette.now,
    alignItems: 'center',
  },
  nowLabelText: { fontFamily: fonts.bold, fontSize: 11, color: palette.white },
  body: { flexDirection: 'row' },
  // Pinned patient column, divided from the timeline by a vertical line.
  patientColumn: {
    width: PATIENT_COLUMN_WIDTH,
    backgroundColor: palette.surface,
    borderRightWidth: 1,
    borderColor: palette.borderField,
  },
  patientCell: {
    height: ROW_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderColor: palette.borderField,
  },
  patientName: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    lineHeight: 22,
    color: palette.text,
    textAlign: 'center',
    marginTop: 8,
  },
  patientMeta: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: palette.muted,
    textAlign: 'center',
    marginTop: 2,
  },
  track: {
    height: ROW_HEIGHT,
    borderBottomWidth: 1,
    borderColor: palette.borderField,
    justifyContent: 'center',
  },
  block: {
    position: 'absolute',
    top: 10,
    bottom: 10,
    borderRadius: radius.block,
    paddingHorizontal: 12,
    paddingVertical: 10,
    overflow: 'hidden',
  },
  blockCurrent: { borderWidth: 2, borderColor: palette.primaryStrong },
  blockPast: { opacity: 0.5 },
  blockTitle: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22 },
  blockMeta: {
    fontFamily: fonts.medium,
    fontSize: 14,
    marginTop: 4,
    opacity: 0.85,
  },
  medRow: { flexDirection: 'row', alignItems: 'center', marginTop: 'auto' },
  medText: { fontFamily: fonts.semibold, fontSize: 14, marginLeft: 4 },
  noActivities: {
    position: 'absolute',
    fontFamily: fonts.regular,
    fontSize: 16,
    color: palette.muted,
    paddingLeft: 24,
  },
  nowLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    marginLeft: -1,
    backgroundColor: palette.now,
  },
});

export default forwardRef(ScheduleTimeline);
