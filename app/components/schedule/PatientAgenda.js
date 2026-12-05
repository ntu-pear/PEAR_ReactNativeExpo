// Patient view of Patient Schedules (CLAUDE.md "Patient view"): patient list
// on the left, the selected patient's agenda on a vertical time scale on the
// right, with a Favourite toggle.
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
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';

import { palette, fonts, radius } from 'app/config/theme';
import Avatar from 'app/components/ui/Avatar';
import MedicationModal from 'app/components/MedicationModal';
import { activityColors } from 'app/utility/activityCategory';
import { centreDay } from 'app/utility/centreClock';
import {
  activityStatus,
  centreMinuteOfDay,
  mergeAdjacentActivities,
  minuteOfDay,
  timelineRange,
} from 'app/utility/dashboardTimeline';
import {
  displayName,
  hhmm,
  statusLabel,
  timeRangeLabel,
} from 'app/components/schedule/scheduleShared';

const LIST_WIDTH = 300;
const HALF_HOUR_HEIGHT = 119;
const PX_PER_MIN = HALF_HOUR_HEIGHT / 30;
const SCALE_WIDTH = 88;

// Short summary under each name in the list.
const summaryFor = (row, now) => {
  const acts = row.activities;
  if (!acts.length) return 'No activities today';
  const current = acts.find(
    (a) => activityStatus(a, row.date, now) === 'current',
  );
  if (current) return `Now: ${current.activityTitle}`;
  const next = acts.find(
    (a) => activityStatus(a, row.date, now) === 'upcoming',
  );
  if (next) return `Next: ${next.activityTitle} · ${timeRangeLabel(next)}`;
  return `${acts.length} ${acts.length === 1 ? 'activity' : 'activities'} done`;
};

function PatientAgenda(
  {
    rows = [],
    favoriteIds = new Set(),
    onToggleFavourite = () => {},
    now = new Date(),
    onPressPatient = () => {},
    navigation,
    refreshing = false,
    onRefresh,
    emptyComponent = null,
    testID = 'dashboard_patient_view',
  },
  ref,
) {
  const listRef = useRef(null);
  const agendaRef = useRef(null);
  const [selectedId, setSelectedId] = useState(null);
  const [medication, setMedication] = useState(null);

  useImperativeHandle(ref, () => ({
    scrollToTop: () => {
      listRef.current?.scrollTo({ y: 0, animated: true });
      agendaRef.current?.scrollTo({ y: 0, animated: true });
    },
  }));

  const mergedRows = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        activities: mergeAdjacentActivities(row.activities || []),
      })),
    [rows],
  );

  // Keep a valid selection when the list changes (search, filter, date).
  useEffect(() => {
    if (!mergedRows.some((r) => String(r.patientID) === String(selectedId))) {
      setSelectedId(mergedRows[0]?.patientID ?? null);
    }
  }, [mergedRows, selectedId]);

  const selected = mergedRows.find(
    (r) => String(r.patientID) === String(selectedId),
  );

  if (mergedRows.length === 0) {
    return <View style={styles.flex}>{emptyComponent}</View>;
  }

  const renderListItem = (row) => {
    const name = displayName(row);
    const isSel = selected && row.patientID === selected.patientID;
    const fav = favoriteIds.has(String(row.patientID));
    return (
      <TouchableOpacity
        key={`l_${row.patientID}`}
        style={[styles.listItem, isSel ? styles.listItemSel : null]}
        onPress={() => setSelectedId(row.patientID)}
        accessibilityRole="button"
        accessibilityState={{ selected: !!isSel }}
        testID={`${testID}_patient_${row.patientID}`}
      >
        <Avatar name={name} uri={row.patientImage || undefined} size={48} />
        <View style={styles.listText}>
          <Text style={styles.listName} numberOfLines={1}>
            {name}
            {fav ? ' ★' : ''}
          </Text>
          <Text style={styles.listSummary} numberOfLines={2}>
            {summaryFor(row, now)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderAgenda = () => {
    if (!selected) return null;
    const name = displayName(selected);
    const fav = favoriteIds.has(String(selected.patientID));
    const acts = selected.activities;
    const [rangeStart, rangeEnd] = timelineRange([selected]);
    const height = (rangeEnd - rangeStart) * PX_PER_MIN;
    const yFor = (m) => (m - rangeStart) * PX_PER_MIN;
    const nowMinute = centreMinuteOfDay(now);
    const showNow =
      selected.date === centreDay(now) &&
      nowMinute >= rangeStart &&
      nowMinute <= rangeEnd;
    const ticks = [];
    for (let m = rangeStart; m < rangeEnd; m += 30) ticks.push(m);

    return (
      <>
        <View style={styles.agendaHeader}>
          <TouchableOpacity
            onPress={() => onPressPatient(selected.patientID)}
            accessibilityRole="button"
            accessibilityLabel={`Open profile of ${name}`}
            testID={`${testID}_profile`}
          >
            <Avatar
              name={name}
              uri={selected.patientImage || undefined}
              size={56}
            />
          </TouchableOpacity>
          <View style={styles.agendaTitleWrap}>
            <Text style={styles.agendaName} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.agendaSub}>
              {acts.length} {acts.length === 1 ? 'activity' : 'activities'}{' '}
              {selected.date === centreDay(now) ? 'today' : 'this day'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.favButton, fav ? styles.favButtonOn : null]}
            onPress={() => onToggleFavourite(selected.patientID)}
            accessibilityRole="button"
            accessibilityState={{ selected: fav }}
            testID={`${testID}_favourite`}
          >
            <MaterialIcons
              name={fav ? 'star' : 'star-border'}
              size={18}
              color={fav ? palette.favouriteText : palette.text2}
            />
            <Text
              style={[
                styles.favText,
                fav ? { color: palette.favouriteText } : null,
              ]}
            >
              Favourite
            </Text>
          </TouchableOpacity>
        </View>
        <ScrollView
          ref={agendaRef}
          contentContainerStyle={styles.agendaContent}
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            ) : undefined
          }
        >
          {acts.length === 0 ? (
            <Text style={styles.noActivities}>No activities scheduled</Text>
          ) : (
            <View style={{ height: height + 16 }}>
              {ticks.map((m) => (
                <View key={m} style={[styles.tickRow, { top: yFor(m) }]}>
                  <Text style={styles.tickText}>{hhmm(m)}</Text>
                </View>
              ))}
              {acts.map((a, i) => {
                const start = minuteOfDay(a.startTime);
                const end = minuteOfDay(a.endTime);
                if (end <= start) return null;
                const tone = activityColors(a.activityTitle);
                const status = activityStatus(a, selected.date, now);
                const hasMeds = (a.medications || []).length > 0;
                const label = statusLabel(a, selected.date, now);
                return (
                  <TouchableOpacity
                    key={`a_${i}`}
                    testID={`${testID}_block_${i}`}
                    activeOpacity={hasMeds ? 0.7 : 1}
                    onPress={
                      hasMeds
                        ? () =>
                            setMedication({
                              row: selected,
                              medications: a.medications,
                            })
                        : undefined
                    }
                    style={[
                      styles.block,
                      {
                        top: yFor(start) + 6,
                        height: (end - start) * PX_PER_MIN - 12,
                        backgroundColor: tone.fill,
                      },
                      tone.dashed
                        ? {
                            borderColor: tone.dashed,
                            borderStyle: 'dashed',
                            borderWidth: 1,
                          }
                        : null,
                      // Fade only blocks finished earlier today.
                      status === 'past' && selected.date === centreDay(now)
                        ? styles.blockPast
                        : null,
                    ]}
                  >
                    <View style={styles.blockHead}>
                      <Text
                        style={[styles.blockTitle, { color: tone.text }]}
                        numberOfLines={1}
                      >
                        {a.activityTitle}
                      </Text>
                      {status === 'current' ? (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>In progress</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={[styles.blockMeta, { color: tone.text }]}>
                      {timeRangeLabel(a)}
                      {label && status !== 'current' ? ` · ${label}` : ''}
                    </Text>
                    {hasMeds ? (
                      <View style={styles.medRow}>
                        <MaterialCommunityIcons
                          name="pill"
                          size={15}
                          color={tone.text}
                        />
                        <Text style={[styles.medText, { color: tone.text }]}>
                          {a.medications.length === 1
                            ? 'Medication · tap for details'
                            : `${a.medications.length} medications · tap for details`}
                        </Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
              {showNow ? (
                <View
                  pointerEvents="none"
                  style={[styles.nowRow, { top: yFor(nowMinute) }]}
                  testID="dashboard_current_time"
                >
                  <View style={styles.nowLabel}>
                    <Text style={styles.nowLabelText}>{hhmm(nowMinute)}</Text>
                  </View>
                  <View style={styles.nowLine} />
                </View>
              ) : null}
            </View>
          )}
        </ScrollView>
      </>
    );
  };

  return (
    <View style={styles.split} testID={testID}>
      <View style={styles.list}>
        <ScrollView ref={listRef} contentContainerStyle={styles.listContent}>
          <Text style={styles.listHeader}>
            {mergedRows.length}{' '}
            {mergedRows.length === 1 ? 'PATIENT' : 'PATIENTS'}
          </Text>
          {mergedRows.map(renderListItem)}
        </ScrollView>
      </View>
      <View style={styles.flex}>{renderAgenda()}</View>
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
  split: {
    flex: 1,
    flexDirection: 'row',
    borderTopWidth: 1,
    borderColor: palette.border,
  },
  list: {
    width: LIST_WIDTH,
    backgroundColor: palette.background,
    borderRightWidth: 1,
    borderColor: palette.border,
  },
  listContent: { padding: 12, paddingBottom: 160 },
  listHeader: {
    fontFamily: fonts.bold,
    fontSize: 13,
    letterSpacing: 0.8,
    color: palette.muted,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    marginBottom: 4,
  },
  listItemSel: {
    backgroundColor: palette.primaryTint,
    borderColor: palette.primaryStrong,
  },
  listText: { flex: 1, marginLeft: 12 },
  listName: { fontFamily: fonts.semibold, fontSize: 17, color: palette.text },
  listSummary: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: palette.text3,
    marginTop: 2,
  },
  agendaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  agendaTitleWrap: { flex: 1, marginLeft: 14 },
  agendaName: { fontFamily: fonts.bold, fontSize: 24, color: palette.text },
  agendaSub: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: palette.muted,
    marginTop: 2,
  },
  favButton: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingHorizontal: 16,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: palette.borderField,
    backgroundColor: palette.surface,
  },
  favButtonOn: {
    backgroundColor: palette.favouriteTint,
    borderColor: palette.favouriteBorder,
  },
  favText: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: palette.text2,
    marginLeft: 6,
  },
  agendaContent: { paddingTop: 8, paddingRight: 24, paddingBottom: 160 },
  tickRow: {
    position: 'absolute',
    left: 0,
    right: -24,
    height: HALF_HOUR_HEIGHT,
    borderTopWidth: 1,
    borderColor: palette.divider,
  },
  tickText: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: palette.muted,
    paddingLeft: 24,
    paddingTop: 8,
  },
  block: {
    position: 'absolute',
    left: SCALE_WIDTH,
    right: 0,
    borderRadius: 16,
    padding: 16,
    overflow: 'hidden',
  },
  blockPast: { opacity: 0.5 },
  blockHead: { flexDirection: 'row', alignItems: 'center' },
  blockTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 18 },
  blockMeta: { fontFamily: fonts.medium, fontSize: 15, marginTop: 4 },
  badge: {
    backgroundColor: palette.primaryStrong,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginLeft: 8,
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 12, color: palette.white },
  medRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  medText: { fontFamily: fonts.semibold, fontSize: 14, marginLeft: 6 },
  nowRow: {
    position: 'absolute',
    left: 0,
    right: -24,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: -9,
  },
  nowLabel: {
    marginLeft: 14,
    backgroundColor: palette.now,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  nowLabelText: { fontFamily: fonts.bold, fontSize: 11, color: palette.white },
  nowLine: { flex: 1, height: 2, backgroundColor: palette.now, marginLeft: 8 },
  noActivities: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: palette.muted,
    padding: 24,
  },
});

export default forwardRef(PatientAgenda);
