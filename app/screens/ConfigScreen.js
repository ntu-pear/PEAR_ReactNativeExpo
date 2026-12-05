import React, { useContext, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import { format } from 'date-fns';
import AuthContext from 'app/auth/context';
import routes from 'app/navigation/routes';
import { useScheduleGenerator } from 'app/components/redesign/ConfigCard';
import PrimaryButton from 'app/components/ui/PrimaryButton';
import Card from 'app/components/ui/Card';
import {
  palette,
  fonts,
  radius,
  layout,
  screenPadding,
} from 'app/config/theme';

// "Others" panel: every existing Config link is kept.
const LINKS = [
  {
    testID: 'manage_centre_activities',
    label: 'Manage Centre Activities and Availability',
    route: routes.CENTRE_ACTIVITIES,
    group: 'centre',
  },
  {
    testID: 'next_week_preview',
    label: 'Next-Week Schedule Preview',
    route: routes.NEXT_WEEK_PREVIEW,
    group: 'schedule',
  },
  {
    testID: 'activity_templates',
    label: 'Activity Templates',
    route: routes.ACTIVITY_TEMPLATES,
    group: 'centre',
  },
];

const MENU = [
  {
    key: 'generate',
    label: 'Generate Schedule',
    icon: 'calendar-month-outline',
  },
  { key: 'others', label: 'Others', icon: 'dots-horizontal' },
];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

// "27 Sep – 3 Oct 2026" / "4 – 10 Oct 2026"
const rangeLabel = (start, end) => {
  if (start.getFullYear() !== end.getFullYear()) {
    return `${format(start, 'd MMM yyyy')} – ${format(end, 'd MMM yyyy')}`;
  }
  if (start.getMonth() !== end.getMonth()) {
    return `${format(start, 'd MMM')} – ${format(end, 'd MMM yyyy')}`;
  }
  return `${format(start, 'd')} – ${format(end, 'd MMM yyyy')}`;
};

// Month grid (Sun-first) for the month containing `anchor`.
const monthWeeks = (anchor) => {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const gridStart = addDays(first, -first.getDay());
  const weeks = [];
  let cursor = gridStart;
  do {
    const week = [];
    for (let i = 0; i < 7; i++) {
      week.push(cursor);
      cursor = addDays(cursor, 1);
    }
    weeks.push(week);
  } while (cursor.getMonth() === anchor.getMonth());
  return weeks;
};

function WeekCalendar({ weekStart, today }) {
  const weeks = useMemo(() => monthWeeks(weekStart), [weekStart]);
  const month = weekStart.getMonth();
  return (
    <Card style={styles.calendar} testID="config_calendar">
      <View style={styles.calHeader}>
        <Text style={styles.calTitle}>{format(weekStart, 'MMMM yyyy')}</Text>
        <View style={styles.legend}>
          <View style={styles.legendWeek} />
          <Text style={styles.legendText}>Selected week</Text>
          <View style={styles.legendToday} />
          <Text style={styles.legendText}>Today</Text>
        </View>
      </View>
      <View style={styles.calRow}>
        {DAY_NAMES.map((d) => (
          <Text key={d} style={styles.dayName}>
            {d}
          </Text>
        ))}
      </View>
      {weeks.map((week) => {
        const selected = sameDay(week[0], weekStart);
        return (
          <View
            key={week[0].toISOString()}
            style={[styles.calRow, styles.weekRow, selected && styles.weekSel]}
          >
            {week.map((day) => {
              const isToday = sameDay(day, today);
              const outside = day.getMonth() !== month && !selected;
              return (
                <View key={day.toISOString()} style={styles.dayCell}>
                  <View style={[styles.dayCircle, isToday && styles.today]}>
                    <Text
                      style={[
                        styles.dayText,
                        outside && styles.dayOutside,
                        selected && styles.daySel,
                        isToday && styles.todayText,
                      ]}
                    >
                      {day.getDate()}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        );
      })}
    </Card>
  );
}

function GeneratePanel() {
  const { generate, thisWeek, nextWeek, weekAfterNext } =
    useScheduleGenerator();
  const today = useMemo(() => startOfDay(new Date()), []);
  // Weeks run Sunday to Saturday, the same as useGetWeekDates.
  const thisStart = useMemo(() => addDays(today, -today.getDay()), [today]);
  const weeks = [
    { key: 'this', title: 'This week', start: thisStart, checkWeek: thisWeek },
    {
      key: 'next',
      title: 'Next week',
      start: addDays(thisStart, 7),
      checkWeek: nextWeek,
    },
    {
      key: 'later',
      title: '2 weeks later',
      start: addDays(thisStart, 14),
      checkWeek: weekAfterNext,
    },
  ];
  const [selectedKey, setSelectedKey] = useState('this');
  const selected = weeks.find((w) => w.key === selectedKey) || weeks[0];

  return (
    <>
      <Text style={styles.heading}>Generate Schedule</Text>
      <Text style={styles.subheading}>
        Choose which week to create activity schedules for.
      </Text>
      {weeks.map((w) => {
        const isSel = w.key === selectedKey;
        return (
          <TouchableOpacity
            key={w.key}
            testID={`config_week_${w.key}`}
            onPress={() => setSelectedKey(w.key)}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSel }}
            style={[styles.weekCard, isSel && styles.weekCardSel]}
            activeOpacity={0.8}
          >
            <View style={[styles.radio, isSel && styles.radioSel]}>
              {isSel ? <View style={styles.radioDot} /> : null}
            </View>
            <View>
              <Text style={styles.weekTitle}>{w.title}</Text>
              <Text style={styles.weekRange}>
                {rangeLabel(w.start, addDays(w.start, 6))}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
      <WeekCalendar weekStart={selected.start} today={today} />
      <PrimaryButton
        title="Generate"
        variant="strong"
        fullWidth
        height={60}
        style={styles.generate}
        textStyle={styles.generateText}
        onPress={() => generate(selected.checkWeek)}
        testID="config_generate"
      />
    </>
  );
}

function OthersPanel({ navigation }) {
  const renderLink = (link) => (
    <TouchableOpacity
      key={link.testID}
      accessibilityRole="button"
      style={styles.linkRow}
      testID={link.testID}
      onPress={() => navigation.navigate(link.route)}
    >
      <Text style={styles.linkLabel}>{link.label}</Text>
      <MaterialIcons
        name="chevron-right"
        size={28}
        color={palette.primaryStrong}
      />
    </TouchableOpacity>
  );
  return (
    <>
      <Text style={styles.heading}>Others</Text>
      <Text style={styles.subheading}>Centre and schedule settings.</Text>
      <Text style={styles.groupLabel}>CENTRE</Text>
      <Card style={styles.linkCard}>
        {LINKS.filter((l) => l.group === 'centre').map(renderLink)}
      </Card>
      <Text style={styles.groupLabel}>SCHEDULE</Text>
      <Card style={styles.linkCard}>
        {LINKS.filter((l) => l.group === 'schedule').map(renderLink)}
      </Card>
    </>
  );
}

export default function ConfigScreen({ navigation }) {
  const { user } = useContext(AuthContext) || {};
  const [section, setSection] = useState('generate');
  if (
    String(user?.roleName || user?.role || '').toUpperCase() !== 'SUPERVISOR'
  ) {
    return (
      <View style={styles.denied}>
        <Text style={styles.deniedText}>
          Configuration requires Supervisor access.
        </Text>
      </View>
    );
  }
  return (
    <View style={styles.screen}>
      <View style={styles.sidebar}>
        <Text style={styles.sideLabel}>SETTINGS</Text>
        {MENU.map((item) => {
          const active = item.key === section;
          return (
            <TouchableOpacity
              key={item.key}
              testID={`config_menu_${item.key}`}
              onPress={() => setSection(item.key)}
              style={[styles.menuItem, active && styles.menuItemActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <MaterialCommunityIcons
                name={item.icon}
                size={24}
                color={active ? palette.primaryText : palette.text2}
              />
              <Text style={[styles.menuText, active && styles.menuTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <ScrollView
        style={styles.panel}
        contentContainerStyle={styles.panelContent}
      >
        {section === 'generate' ? (
          <GeneratePanel />
        ) : (
          <OthersPanel navigation={navigation} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: palette.background,
  },
  sidebar: {
    width: layout.configSidebarWidth,
    backgroundColor: palette.surface,
    borderRightWidth: 1,
    borderRightColor: palette.border,
    paddingHorizontal: 14,
    paddingTop: 24,
  },
  sideLabel: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    letterSpacing: 1,
    color: palette.muted,
    marginLeft: 16,
    marginBottom: 12,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 62,
    paddingHorizontal: 16,
    borderRadius: radius.tile,
    marginBottom: 6,
  },
  menuItemActive: { backgroundColor: palette.primaryTint },
  menuText: {
    fontFamily: fonts.regular,
    fontSize: 18,
    color: palette.text2,
    marginLeft: 12,
  },
  menuTextActive: { fontFamily: fonts.semibold, color: palette.primaryText },
  panel: { flex: 1 },
  panelContent: { padding: screenPadding + 8, paddingBottom: 48 },
  heading: { fontFamily: fonts.bold, fontSize: 30, color: palette.text },
  subheading: {
    fontFamily: fonts.regular,
    fontSize: 17,
    color: palette.text3,
    marginTop: 6,
    marginBottom: 20,
  },
  weekCard: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 88,
    paddingHorizontal: 20,
    borderRadius: radius.tile,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    marginBottom: 12,
  },
  weekCardSel: {
    borderWidth: 2,
    borderColor: palette.primaryStrong,
    backgroundColor: palette.primaryTint,
    paddingHorizontal: 19,
  },
  radio: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: palette.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 18,
  },
  radioSel: { borderColor: palette.primaryStrong },
  radioDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: palette.primaryStrong,
  },
  weekTitle: { fontFamily: fonts.bold, fontSize: 20, color: palette.text },
  weekRange: {
    fontFamily: fonts.regular,
    fontSize: 16,
    color: palette.text3,
    marginTop: 4,
  },
  calendar: { padding: 20, marginTop: 8 },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  calTitle: { fontFamily: fonts.bold, fontSize: 21, color: palette.text },
  legend: { flexDirection: 'row', alignItems: 'center' },
  legendWeek: {
    width: 14,
    height: 14,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: palette.primaryStrong,
    backgroundColor: palette.primaryTint2,
    marginRight: 6,
  },
  legendToday: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: palette.todayFill,
    marginLeft: 14,
    marginRight: 6,
  },
  legendText: { fontFamily: fonts.regular, fontSize: 15, color: palette.text3 },
  calRow: { flexDirection: 'row', alignItems: 'center' },
  dayName: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: palette.text3,
    paddingBottom: 8,
  },
  weekRow: {
    minHeight: 58,
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: radius.button,
    marginTop: 8,
  },
  weekSel: {
    borderColor: palette.primaryStrong,
    backgroundColor: palette.primaryTint2,
  },
  dayCell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dayCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  today: { backgroundColor: palette.todayFill },
  dayText: { fontFamily: fonts.medium, fontSize: 19, color: palette.text },
  dayOutside: { color: palette.subtle },
  daySel: { fontFamily: fonts.bold, color: palette.primaryText },
  todayText: { fontFamily: fonts.bold, color: palette.now },
  generate: { marginTop: 24 },
  generateText: { fontSize: 18 },
  groupLabel: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    letterSpacing: 1,
    color: palette.muted,
    marginTop: 8,
    marginBottom: 8,
  },
  linkCard: { paddingHorizontal: 20, marginBottom: 16 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 66,
    borderBottomWidth: 1,
    borderBottomColor: palette.divider,
  },
  linkLabel: {
    fontFamily: fonts.medium,
    fontSize: 18,
    color: palette.text,
    flexShrink: 1,
  },
  denied: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.background,
  },
  deniedText: { fontFamily: fonts.medium, fontSize: 18, color: palette.text3 },
});
