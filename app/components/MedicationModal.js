// Libs
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

// Configurations
import routes from 'app/navigation/routes';
import { palette, fonts } from 'app/config/theme';

// Components
import Dialog from 'app/components/ui/Dialog';
import MedicationItem from 'app/components/redesign/MedicationItem';

// Utilities
import { convertDateDMY } from 'app/utility/miscFunctions';

// Medication details dialog (design screens 05-06). The "not the assigned
// caregiver" confirmation is shown inline inside each MedicationItem, so no
// popup is stacked on top of this dialog.
const MedicationModal = ({
  isModalVisible,
  setIsModalVisible,
  medications = [],
  patientName,
  patientID,
  date,
  navigation,
}) => {
  const onClose = () => setIsModalVisible(false);
  // convertDateDMY returns a timestamp; MedicationItem needs a Date.
  const administrationDate =
    typeof date === 'string' && date.includes('/')
      ? new Date(convertDateDMY(date))
      : new Date();

  const onPressViewAll = () => {
    navigation.push(routes.PATIENT_MEDICATION, { patientID: patientID });
  };

  const count = medications.length;
  const subtitle = [
    date,
    `${count} ${count === 1 ? 'medication' : 'medications'} today`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Dialog
      visible={isModalVisible}
      onClose={onClose}
      title={`Medication · ${patientName || ''}`}
      subtitle={subtitle}
      width="70%"
      testID="medication_dialog"
    >
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
      >
        {medications.map((item, i) => (
          <View key={i} style={i > 0 ? styles.itemGap : null}>
            <MedicationItem
              medID={item.medID}
              patientID={item.patientID}
              patientName={item.patientName}
              medName={item.medName}
              medDosage={item.medDosage}
              medTime={item.medTime}
              medNote={item.medNote}
              date={administrationDate}
            />
          </View>
        ))}
      </ScrollView>
      <TouchableOpacity
        style={styles.viewAll}
        onPress={onPressViewAll}
        accessibilityRole="link"
      >
        <Text style={styles.viewAllText}>
          View all medications for {patientName}
        </Text>
        <MaterialIcons
          name="arrow-forward"
          size={16}
          color={palette.primaryStrong}
        />
      </TouchableOpacity>
    </Dialog>
  );
};

const styles = StyleSheet.create({
  list: { flexGrow: 0 },
  listContent: { paddingBottom: 4 },
  itemGap: { marginTop: 16 },
  viewAll: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    minHeight: 44,
    marginTop: 8,
  },
  viewAllText: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: palette.primaryStrong,
    marginRight: 4,
  },
});

export default MedicationModal;
