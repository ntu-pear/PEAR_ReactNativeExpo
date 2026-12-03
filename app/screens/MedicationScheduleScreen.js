import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  AppState,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import AuthContext from 'app/auth/context';
import scheduleApi from 'app/api/schedule';
import patientApi from 'app/api/patient';
import userApi from 'app/api/user';
import colors from 'app/config/colors';
import typography from 'app/config/typography';
import requestDeadline from 'app/utility/requestDeadline';
import {
  canRecordMedication,
  currentUserId,
  todayAdministerDate,
} from 'app/utility/medicationAdminister';
import {
  medicationDoseKey,
  medicationDoseRows,
  medicationDoseStatus,
  medicationDoseMatches,
  medicationReadMessage,
} from 'app/utility/medicationDoseRead';
import { confirmAndLogMedicationAdministration } from 'app/utility/confirmMedicationAdministration';
import {
  loadDoseNames,
  patientLabel,
  staffLabel,
} from 'app/utility/medicationDoseNames';

const Control = ({ title, testID, disabled, onPress, style }) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel={title}
    accessibilityState={{ disabled: !!disabled }}
    disabled={disabled}
    onPress={onPress}
    testID={testID}
    style={[styles.button, style, disabled && styles.disabled]}
  >
    <Text style={styles.buttonText}>{title}</Text>
  </TouchableOpacity>
);
const clock = (time) => `${time.slice(0, 2)}:${time.slice(2)}`;

export default function MedicationScheduleScreen() {
  const { user } = useContext(AuthContext);
  const permitted = canRecordMedication(user);
  const owner = JSON.stringify([
    currentUserId(user),
    user?.roleName || user?.role,
  ]);
  const currentOwner = useRef(owner);
  currentOwner.current = owner;
  const focused = useIsFocused();
  const generation = useRef(0);
  const [reload, setReload] = useState(0);
  const [snapshot, setSnapshot] = useState({
    owner: null,
    rows: [],
    loading: true,
  });
  const [busy, setBusy] = useState(false);
  const [names, setNames] = useState({ owner: null, patients: {}, staff: {} });
  const shownNames = names.owner === owner ? names : null;
  const [now, setNow] = useState(Date.now);
  const day = todayAdministerDate(new Date(now));
  const [search, setSearch] = useState({ owner, value: '' });
  const query = search.owner === owner ? search.value : '';
  // Re-evaluate visible status and the centre day without polling the data API.
  useEffect(() => {
    if (!focused || !permitted) return;
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 15000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [focused, permitted]);
  useFocusEffect(
    useCallback(() => {
      const version = ++generation.current;
      let active = true;
      if (permitted && day === todayAdministerDate()) {
        setSnapshot({ owner, reload, day, rows: [], loading: true });
        (async () => {
          let next;
          try {
            // This endpoint generates today's slots, so it is called once per load.
            // Names are looked up afterwards and never delay the doses.
            const response = await requestDeadline(
              scheduleApi.getMedicationScheduleV1(),
            );
            if (!response?.ok)
              next = {
                rows: [],
                error: medicationReadMessage(response?.status),
                status: response?.status,
              };
            else next = { rows: medicationDoseRows(response.data) };
          } catch {
            next = { rows: [], error: medicationReadMessage() };
          }
          if (
            active &&
            version === generation.current &&
            owner === currentOwner.current
          ) {
            if (day !== todayAdministerDate()) {
              setNow(Date.now());
              return;
            }
            setSnapshot({ ...next, owner, reload, day, loading: false });
            if (next.rows.length) {
              loadDoseNames({ rows: next.rows, patientApi, userApi })
                .then((found) => {
                  if (
                    active &&
                    version === generation.current &&
                    owner === currentOwner.current
                  )
                    setNames((prev) => {
                      const same = prev.owner === owner;
                      return {
                        owner,
                        patients: {
                          ...(same ? prev.patients : {}),
                          ...found.patients,
                        },
                        staff: { ...(same ? prev.staff : {}), ...found.staff },
                      };
                    });
                })
                .catch(() => {});
            }
          }
        })();
      }
      return () => {
        active = false;
        generation.current += 1;
      };
    }, [owner, permitted, reload, day]),
  );

  if (!permitted)
    return (
      <Text testID="dose_access_denied" style={styles.message}>
        Today’s medication is available to caregivers and supervisors.
      </Text>
    );
  if (
    !focused ||
    snapshot.owner !== owner ||
    snapshot.reload !== reload ||
    snapshot.day !== day ||
    snapshot.loading
  )
    return <ActivityIndicator testID="dose_loading" style={styles.message} />;

  const administer = async (row) => {
    if (busy) return;
    const version = generation.current;
    const isCurrent = () =>
      currentOwner.current === owner &&
      generation.current === version &&
      todayAdministerDate() === day;
    setBusy(true);
    try {
      await confirmAndLogMedicationAdministration({
        user,
        isCurrent,
        patientID: row.PatientID,
        patientName: patientLabel(row, shownNames),
        medName: row.PrescriptionName,
        medDosage: 'Not supplied by the schedule',
        medTime: row.AdministerTime,
        administrationDate: row.AdministerDate,
        formatTime: clock,
        onRecorded: () => setReload((value) => value + 1),
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <FlatList
      testID="dose_list"
      style={styles.container}
      contentContainerStyle={styles.content}
      data={snapshot.rows.filter((row) =>
        medicationDoseMatches(row, query, shownNames),
      )}
      extraData={[now, shownNames]}
      keyboardShouldPersistTaps="handled"
      keyExtractor={medicationDoseKey}
      initialNumToRender={15}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Text style={styles.date}>Singapore date {day}</Text>
            <View style={styles.scopeChip}>
              <Text style={styles.scopeText}>
                {String(user?.roleName || user?.role).toUpperCase() ===
                'SUPERVISOR'
                  ? 'All patients'
                  : 'Allocated patients'}
              </Text>
            </View>
          </View>
          <Text style={styles.note}>
            Centre doses for today. Prescriptions and medication courses are
            separate records.
          </Text>
          <View style={styles.searchRow}>
            <TextInput
              testID="dose_search"
              accessibilityLabel="Search by medication, patient or caregiver"
              placeholder="Search medication, patient or caregiver"
              value={query}
              onChangeText={(value) => setSearch({ owner, value })}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.search}
            />
            <Control
              title="Refresh doses"
              testID="dose_refresh"
              disabled={busy}
              style={styles.refreshButton}
              onPress={() => setReload((value) => value + 1)}
            />
          </View>
          {!!snapshot.error && (
            <Text testID="dose_error" style={styles.error}>
              {snapshot.error}
            </Text>
          )}
        </View>
      }
      ListEmptyComponent={
        !snapshot.error ? (
          <Text testID="dose_empty" style={styles.message}>
            {snapshot.rows.length
              ? 'No medication doses match your search.'
              : 'No medication doses are scheduled for today.'}
          </Text>
        ) : null
      }
      renderItem={({ item: row, index }) => {
        const status = medicationDoseStatus(row, new Date(now));
        const given = String(row.Status) === '1';
        return (
          <View style={styles.card} testID={`dose_row_${index}`}>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleBlock}>
                <Text style={styles.medication}>{row.PrescriptionName}</Text>
                <Text style={styles.patient}>
                  {patientLabel(row, shownNames)}
                </Text>
              </View>
              <View style={styles.timeChip}>
                <Text style={styles.timeText}>{clock(row.AdministerTime)}</Text>
                <Text style={styles.timeDate}>{row.AdministerDate}</Text>
              </View>
            </View>
            <View style={styles.cardFooter}>
              <View style={styles.footerInfo}>
                <Text style={styles.detail}>
                  <Text style={styles.label}>Assigned caregiver: </Text>
                  <Text style={styles.value}>
                    {staffLabel(row.AssignedTo, shownNames) || 'Unassigned'}
                  </Text>
                </Text>
                {given ? (
                  <View>
                    <Text style={styles.detail}>
                      <Text style={styles.label}>Administered by: </Text>
                      <Text style={styles.value}>
                        {staffLabel(row.AdministeredBy, shownNames) ||
                          'Not provided'}
                      </Text>
                    </Text>
                    <Text style={styles.detail}>
                      <Text style={styles.label}>Actual administration: </Text>
                      <Text style={styles.value}>
                        {row.ActualAdministerTime || 'Not provided'}
                      </Text>
                    </Text>
                  </View>
                ) : null}
                <View style={[styles.badge, styles[`${status}Badge`]]}>
                  <Text style={[styles.badgeText, styles[status]]}>
                    {given
                      ? '✓ Administered'
                      : status === 'late'
                      ? '! Not administered (late)'
                      : '◷ Not administered'}
                  </Text>
                </View>
              </View>
              {given ? null : (
                <Control
                  title="Administer"
                  testID={`dose_administer_${index}`}
                  disabled={busy || row.AdministerDate !== day}
                  style={styles.administerButton}
                  onPress={() => administer(row)}
                />
              )}
            </View>
          </View>
        );
      }}
    />
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fa' },
  content: { padding: 16, paddingBottom: 32 },
  header: { marginBottom: 4 },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  date: {
    ...typography.heading2,
    color: colors.black_darker,
    flexShrink: 1,
    marginRight: 12,
  },
  scopeChip: {
    backgroundColor: colors.green_lightest,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginVertical: 4,
  },
  scopeText: { ...typography.body1SemiBold, color: colors.black_darker },
  note: {
    ...typography.body2,
    color: colors.grey,
    marginTop: 4,
    marginBottom: 12,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center' },
  search: {
    flex: 1,
    backgroundColor: '#fff',
    borderColor: colors.grey_lighter,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.black_darker,
  },
  refreshButton: { marginVertical: 0, marginLeft: 12 },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.grey_lightest,
    marginVertical: 6,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  cardTitleBlock: { flex: 1, marginRight: 12 },
  medication: { ...typography.heading2, color: colors.black_darker },
  patient: {
    ...typography.subheading1Medium,
    color: colors.black,
    marginTop: 2,
  },
  timeChip: {
    backgroundColor: colors.green_lightest,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
  },
  timeText: { ...typography.heading2, color: colors.black_darker },
  timeDate: { ...typography.body2, color: colors.black },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.grey_lightest,
  },
  footerInfo: { flex: 1, marginRight: 12 },
  detail: { ...typography.body1, marginBottom: 4 },
  label: { color: colors.grey },
  value: { ...typography.body1Medium, color: colors.black_darker },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 4,
  },
  badgeText: { ...typography.body1SemiBold },
  administeredBadge: { backgroundColor: '#e3f3e9' },
  pendingBadge: { backgroundColor: '#fdf1d8' },
  lateBadge: { backgroundColor: colors.pink_lightest },
  administered: { color: '#167045' },
  pending: { color: '#855500' },
  late: { color: '#a51b24' },
  button: {
    alignSelf: 'flex-start',
    backgroundColor: colors.green,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 6,
    marginVertical: 8,
  },
  administerButton: { alignSelf: 'flex-end', marginVertical: 0 },
  buttonText: { color: '#fff', fontWeight: '600' },
  disabled: { opacity: 0.45 },
  message: { margin: 20 },
  error: { color: '#a51b24', marginTop: 12 },
});
