import React, { useContext } from 'react';
import { Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AuthContext from 'app/auth/context';
import routes from 'app/navigation/routes';
import ScheduleAccordion from 'app/components/ScheduleAccordion';
import colors from 'app/config/colors';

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

export default function ConfigScreen({ navigation }) {
  const { user } = useContext(AuthContext) || {};
  if (
    String(user?.roleName || user?.role || '').toUpperCase() !== 'SUPERVISOR'
  ) {
    return <Text>Configuration requires Supervisor access.</Text>;
  }
  const renderLink = (link) => (
    <TouchableOpacity
      key={link.testID}
      accessibilityRole="button"
      style={styles.button}
      testID={link.testID}
      onPress={() => navigation.navigate(link.route)}
    >
      <Text style={styles.label}>{link.label}</Text>
      <MaterialIcons name="chevron-right" size={24} color={colors.green} />
    </TouchableOpacity>
  );
  return (
    <View style={styles.content}>
      <Text style={styles.section}>CENTRE</Text>
      {LINKS.filter((link) => link.group === 'centre').map(renderLink)}
      <Text style={styles.section}>SCHEDULE</Text>
      {LINKS.filter((link) => link.group === 'schedule').map(renderLink)}
      <ScheduleAccordion compact />
    </View>
  );
}
const styles = StyleSheet.create({
  content: { flex: 1, paddingTop: 4, backgroundColor: colors.white },
  section: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: colors.grey,
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 2,
  },
  button: {
    marginHorizontal: 16,
    marginVertical: 6,
    paddingHorizontal: 16,
    minHeight: 56,
    borderRadius: 8,
    backgroundColor: colors.green_lightest,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: { fontSize: 16, lineHeight: 22, color: colors.black, flexShrink: 1 },
});
