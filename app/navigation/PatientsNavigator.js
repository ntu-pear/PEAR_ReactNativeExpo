import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import PatientsScreen from 'app/screens/PatientsScreen';
import ActivityWideAdhocPreviewScreen from 'app/screens/ActivityWideAdhocPreviewScreen';
import ManageMedicationScreen from 'app/screens/ManageMedicationScreen';
import MedicationScheduleScreen from 'app/screens/MedicationScheduleScreen';
import PatientProfile from 'app/screens/PatientProfileScreen';
import PatientInformationAccordion from 'app/components/PatientInformationAccordion';
import { format } from 'date-fns';

// Import Constants from routes
import routes from 'app/navigation/routes';
// New top bar only on the redesigned screens; the rest keep the original header.
import stackScreenOptions from 'app/navigation/headerOptions';
import PatientMedicalHistoryScreen from 'app/screens/PatientMedicalHistoryScreen';
import PatientAllergyScreen from 'app/screens/PatientAllergyScreen';
import PatientHolidayScreen from 'app/screens/PatientHolidayScreen';
import PatientHolidayGridScreen from 'app/screens/PatientHolidayGridScreen';
import PatientPhotoAlbumScreen from 'app/screens/PatientPhotoAlbumScreen';
import PatientPhotoGridScreen from 'app/screens/PatientPhotoGridScreen';
import PatientViewPhotoScreen from 'app/screens/PatientViewPhotoScreen';
import ActivityPreferenceScreen from 'app/screens/ActivityPreferenceScreen';
import PatientActivityOverviewScreen from 'app/screens/PatientActivityOverviewScreen';
import PatientPrescriptionScreen from 'app/screens/PatientPrescriptionScreen';
import PatientProblemLog from 'app/screens/PatientProblemLogScreen';
import PatientVitalScreen from 'app/screens/PatientVitalScreen';
import PatientRoutineScreen from 'app/screens/PatientRoutineScreen';
import PatientAddScreen from 'app/screens/PatientAddScreen';
import EditPatientInfoScreen from 'app/screens/EditPatientInfoScreen';
import EditPatientPreferencesScreen from 'app/screens/EditPatientPreferencesScreen';
import EditPatientGuardianScreen from 'app/screens/EditPatientGuardianScreen';
import EditPatientSocialHistScreen from 'app/screens/EditPatientSocialHistScreen';
import PatientMedicationScreen from 'app/screens/PatientMedicationScreen';
import PatientScheduleScreen from 'app/screens/PatientScheduleScreen';
import PatientHistoryScreen from 'app/screens/PatientHistoryScreen';
import PatientAdhocScreen from 'app/screens/PatientAdhocScreen';
import PatientMobilityAidScreen from 'app/screens/PatientMobilityAidsScreen';
import DoctorNoteScreen from 'app/screens/DoctorNoteScreen';

// Refer to this: https://reactnavigation.org/docs/hello-react-navigation
const Stack = createNativeStackNavigator();

// Refer to this for configuration: https://reactnavigation.org/docs/native-stack-navigator#options
function PatientsNavigator() {
  return (
    <Stack.Navigator initialRouteName={routes.PATIENTS_SCREEN}>
      <Stack.Screen
        name={routes.PATIENT_HISTORY}
        component={PatientHistoryScreen}
        options={{ title: 'Patient history' }}
      />
      <Stack.Screen
        name={routes.PATIENT_ADHOC}
        component={PatientAdhocScreen}
        options={{ title: 'Patient Ad Hoc Changes' }}
      />
      <Stack.Screen
        name={routes.ACTIVITY_WIDE_ADHOC_PREVIEW}
        component={ActivityWideAdhocPreviewScreen}
        options={{ headerShown: true, title: 'Activity-wide Ad Hoc Preview' }}
      />
      <Stack.Screen
        name={routes.TODAY_MEDICATION}
        component={MedicationScheduleScreen}
        options={{ headerShown: true, title: 'Today’s Medication' }}
      />
      <Stack.Screen
        name={routes.MANAGE_MEDICATION}
        component={ManageMedicationScreen}
        options={{ headerShown: true, title: 'Centre medication courses' }}
      />
      <Stack.Screen
        name={routes.PATIENTS_SCREEN}
        component={PatientsScreen}
        options={{
          headerShown: true,
          title: 'Patients',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_PROFILE}
        component={PatientProfile}
        options={{
          ...stackScreenOptions,
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Patient Profile',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_INFORMATION}
        component={PatientInformationAccordion}
        options={{
          ...stackScreenOptions,
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Patient Particulars',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_MEDICAL_HISTORY}
        component={PatientMedicalHistoryScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Medical History',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_ALLERGY}
        component={PatientAllergyScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Allergy',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_HOLIDAY}
        component={PatientHolidayScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Holiday',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_HOLIDAY_GRID}
        component={PatientHolidayGridScreen}
        options={({ route }) => {
          const { holidayExperience } = route.params || {};
          let title = 'Holiday Photo Grid';
          if (holidayExperience) {
            const { country, startDate, endDate } = holidayExperience;
            const formattedStartDate = startDate
              ? format(new Date(startDate), 'dd/MM/yyyy')
              : '';
            const formattedEndDate = endDate
              ? format(new Date(endDate), 'dd/MM/yyyy')
              : '';
            title = `${country} (${formattedStartDate} - ${formattedEndDate})`;
          }
          return {
            headerShown: true,
            headerBackTitleVisible: false,
            title,
          };
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_PHOTO_ALBUM}
        component={PatientPhotoAlbumScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Photo Album',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_PHOTO_GRID}
        component={PatientPhotoGridScreen}
        options={({ route }) => ({
          headerShown: true,
          headerBackTitleVisible: false,
          title: route.params?.albumCategoryName || 'Photo Grid',
        })}
      />

      <Stack.Screen
        name={routes.PATIENT_VIEW_PHOTO}
        component={PatientViewPhotoScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'View Photo',
        }}
      />
      <Stack.Screen
        name={routes.ACTIVITY_PREFERENCE}
        component={ActivityPreferenceScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Preference',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_ACTIVITY_OVERVIEW}
        component={PatientActivityOverviewScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Activity Overview',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_PRESCRIPTION}
        component={PatientPrescriptionScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Prescription',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_PROBLEM_LOG}
        component={PatientProblemLog}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Problem Log',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_VITAL}
        component={PatientVitalScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Vital',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_ROUTINE}
        component={PatientRoutineScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Routine',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_MEDICATION}
        component={PatientMedicationScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Medication',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_SCHEDULE}
        component={PatientScheduleScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Schedule',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_MOBILITY_AIDS}
        component={PatientMobilityAidScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Mobility Aid',
        }}
      />
      <Stack.Screen
        name={routes.PATIENT_ADD_PATIENT}
        component={PatientAddScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Add Patient',
        }}
      />
      <Stack.Screen
        name={routes.EDIT_PATIENT_INFO}
        component={EditPatientInfoScreen}
        options={{
          ...stackScreenOptions,
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Edit Patient Info',
        }}
      />
      <Stack.Screen
        name={routes.EDIT_PATIENT_PREFERENCES}
        component={EditPatientPreferencesScreen}
        options={{
          ...stackScreenOptions,
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Edit Patient Preferences',
        }}
      />
      <Stack.Screen
        name={routes.EDIT_PATIENT_GUARDIAN}
        component={EditPatientGuardianScreen}
        options={{
          ...stackScreenOptions,
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Edit Patient Guardian',
        }}
      />
      <Stack.Screen
        name={routes.EDIT_PATIENT_SOCIALHIST}
        component={EditPatientSocialHistScreen}
        options={{
          ...stackScreenOptions,
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Edit Patient Social History',
        }}
      />
      <Stack.Screen
        name={routes.DOCTORNOTE_SCREEN}
        component={DoctorNoteScreen}
        options={{
          headerShown: true,
          headerBackTitleVisible: false,
          title: 'Doctor Note',
        }}
      />
    </Stack.Navigator>
  );
}

export default PatientsNavigator;
