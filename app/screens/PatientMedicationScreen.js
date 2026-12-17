// Libs
import React, { useContext, useEffect, useRef, useState } from 'react';
import { Alert, Keyboard, StyleSheet, TouchableOpacity } from 'react-native';
import { FlatList, View } from 'native-base';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import patientApi from 'app/api/patient';
import requestDeadline from 'app/utility/requestDeadline';
import {
  patientFromApiResponse,
  patientProfileLines,
} from 'app/utility/patientHeader';
import { confirmAndLogMedicationAdministration } from 'app/utility/confirmMedicationAdministration';
import {
  currentUserId,
  canRecordMedication,
  medicationPermissionMessage,
} from 'app/utility/medicationAdminister';

const {
  listPatientMedicationsV1,
  addPatientMedicationV1,
  updatePatientMedicationV1,
  deletePatientMedicationV1,
  readPatientV1,
} = patientApi;

// Utilities
import {
  formatTimeHM24,
  convertTimeMilitary,
  isEmptyObject,
  noDataMessage,
  sortFilterInitialState,
  formatMilitaryToAMPM,
  formatDate,
  formatTimeAMPM,
} from 'app/utility/miscFunctions';

// Navigation
import routes from 'app/navigation/routes';

// Configurations
import colors from 'app/config/colors';

// Auth
import AuthContext from 'app/auth/context';

// Components
import ActivityIndicator from 'app/components/ActivityIndicator';
import AddButton from 'app/components/AddButton';
import MedicationItem from 'app/components/MedicationItem';
import AddPatientMedicationModal from 'app/components/AddPatientMedicationModal';
import ProfileNameButton from 'app/components/ProfileNameButton';
import SearchFilterBar from 'app/components/filter-components/SearchFilterBar';
import Swipeable from 'app/components/swipeable-components/Swipeable';
import EditDeleteUnderlay from 'app/components/swipeable-components/EditDeleteUnderlay';
import DynamicTable from 'app/components/DynamicTable';
import AppText from 'app/components/AppText';
import { loadPrescriptionCatalogue } from 'app/utility/prescriptionCatalogue';
import { loadMedicationPage } from 'app/utility/medicationPage';

function PatientMedicationScreen(props) {
  let { patientID, patientId } = props.route.params;
  if (patientId) {
    patientID = patientId;
  }

  const testID = `medication_screen_${patientID}`;
  const navigation = useNavigation();
  const { user } = useContext(AuthContext);

  // States
  const handledCourseEditor = useRef(null);
  const courseEditorHandlers = useRef(null);
  const courseSaving = useRef(false);
  const [isSavingCourse, setIsSavingCourse] = useState(false);
  const [courseUncertain, setCourseUncertain] = useState(false);
  const [prescriptionChoices, setPrescriptionChoices] = useState([]);
  const [catalogueError, setCatalogueError] = useState('');
  const catalogueGeneration = useRef(0);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [displayMode, setDisplayMode] = useState('rows');
  const [sort, setSort] = useState(sortFilterInitialState);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDataInitialized, setIsDataInitialized] = useState(false);
  const [datetime, setDatetime] = useState(sortFilterInitialState);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isRetry, setIsRetry] = useState(false);
  const [statusCode, setStatusCode] = useState(200);

  const [originalUnparsedData, setOriginalUnparsedData] = useState([]);
  const [originalData, setOriginalData] = useState([]);
  const [data, setData] = useState([]);
  const [formData, setFormData] = useState({
    medicationID: null,
    prescriptionName: '',
    prescriptionListID: null,
    dosage: '',
    administerTime: [],
    instruction: '',
    startDateTime: new Date(),
    endDateTime: new Date(),
    prescriptionRemarks: '',
  });

  const [patientData, setPatientData] = useState({});
  const [courseReadSnapshot, setCourseReadSnapshot] = useState(null);
  const [isScrolling, setIsScrolling] = useState(false);
  const assignedCaregiverId = null;
  const tempCaregiverId = null;
  const refreshMedDataRef = useRef(null);
  const readGeneration = useRef(0);

  // Refresh list
  useFocusEffect(
    React.useCallback(() => {
      if (patientID) {
        refreshMedDataRef.current();
      } else {
        setIsLoading(false);
        setIsError(true);
        setStatusCode(400);
      }
      return () => {
        readGeneration.current += 1;
        catalogueGeneration.current += 1;
      };
    }, [patientID]),
  );

  const refreshMedData = async () => {
    const current = ++readGeneration.current;
    setCourseReadSnapshot(null);
    setIsLoading(true);
    const results = await Promise.allSettled([
      requestDeadline(
        Promise.resolve().then(() =>
          loadMedicationPage({
            readCourses: listPatientMedicationsV1,
            readCatalogue: patientApi.getPrescriptionListV1,
            patientId: patientID,
            allCourses: true,
          }),
        ),
      ),
      requestDeadline(Promise.resolve().then(() => readPatientV1(patientID))),
    ]);
    if (current !== readGeneration.current) {
      return;
    }
    const [medRes, patientRes] = results.map((result) =>
      result.status === 'fulfilled' ? result.value : null,
    );
    const failed = !medRes?.ok || !patientRes?.ok;
    const rows = medRes?.ok ? medRes.data?.data || [] : [];
    setOriginalUnparsedData(rows);
    parseMedicationData(rows);
    setPatientData(patientRes?.ok ? patientFromApiResponse(patientRes) : {});
    setIsError(failed);
    setIsRetry(failed);
    setStatusCode(!medRes?.ok ? medRes?.status : patientRes?.status);
    setIsLoading(false);
    // Filter initialization is transient and may be consumed before the header
    // renders. Editor intents require a completed read for this patient/focus.
    setCourseReadSnapshot(
      failed ? null : { patientId: String(patientID), generation: current },
    );
  };
  refreshMedDataRef.current = refreshMedData;

  // The sort compares values as text, so a course added just now (returned in
  // a different date format) used to land out of order (SP(m) 17.14). Store
  // every date as ISO so text order matches date order.
  const isoDate = (value) => {
    if (value == null || value === '') {
      return value ?? null;
    }
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toISOString();
  };

  const parseMedicationData = (tempData) => {
    const tempMedData = [];
    tempData.forEach((item) => {
      const medTimes = String(item.administerTime ?? '')
        .split(',')
        .map((time) => time.trim())
        .filter(Boolean);
      (medTimes.length ? medTimes : ['']).forEach((time) => {
        tempMedData.push({
          medID: item.medicationID,
          medName: item.prescriptionName || 'Drug name unavailable',
          nameResolved: Boolean(item.prescriptionName),
          medDosage: item.dosage,
          medTime: time ? convertTimeMilitary(time) : '',
          medNote: item.instruction,
          medStartDate: item.startDateTime,
          medEndDate: item.endDateTime,
          // Sort/filter keys only; the display keeps the server's own value.
          medStartSort: isoDate(item.startDateTime),
          medEndSort: isoDate(item.endDateTime),
          medRemarks: item.prescriptionRemarks,
        });
      });
    });
    setOriginalData(tempMedData);
    setData(tempMedData);
    setIsDataInitialized(true);
  };

  const loadChoices = async () => {
    const generation = ++catalogueGeneration.current;
    setPrescriptionChoices([]);
    setCatalogueError('Loading prescription choices...');
    try {
      const options = await loadPrescriptionCatalogue(
        patientApi.getPrescriptionListV1,
      );
      if (generation !== catalogueGeneration.current) {
        return;
      }
      setPrescriptionChoices(options);
      setCatalogueError(
        options.length ? '' : 'No active prescriptions are available.',
      );
    } catch (error) {
      if (generation === catalogueGeneration.current) {
        setCatalogueError(error.message);
      }
    }
  };
  const handleOnClickAddMedication = () => {
    if (courseSaving.current || courseUncertain) {
      return;
    }
    setIsModalVisible(true);
    setModalMode('add');
    loadChoices();
  };
  const saveCourse = async (operation) => {
    if (courseSaving.current || courseUncertain) {
      return;
    }
    courseSaving.current = true;
    setIsSavingCourse(true);
    try {
      const result = await operation();
      if (result?.ok) {
        setIsModalVisible(false);
        Alert.alert('Medication change saved');
        await refreshMedData();
      } else {
        if (result?.problem === 'UNCERTAIN_WRITE') {
          setCourseUncertain(true);
        }
        Alert.alert(
          result?.problem === 'UNCERTAIN_WRITE'
            ? 'Medication change unconfirmed'
            : 'Medication was not changed',
          result?.data?.detail ||
            'Check your permissions and entered information, then retry.',
        );
      }
    } catch (error) {
      Alert.alert(
        'Medication was not changed',
        'The change could not be prepared. Please retry.',
      );
    } finally {
      courseSaving.current = false;
      setIsSavingCourse(false);
    }
  };
  const handleModalSubmitAdd = (medData) =>
    saveCourse(() =>
      addPatientMedicationV1(
        patientID,
        {
          ...medData,
          administerTime: convertAdmTimeToMilitary(medData.administerTime),
        },
        currentUserId(user),
      ),
    );

  const handleEditMedication = (medID) => {
    if (courseSaving.current || courseUncertain) {
      return;
    }
    setModalMode('edit');
    const unparsedMedData = originalUnparsedData.find(
      (x) =>
        String(x.medicationID) === String(medID) &&
        String(x.patientID) === String(patientID),
    );
    if (!unparsedMedData) {
      Alert.alert('Medication not found', 'Please refresh and try again.');
      return;
    }
    setIsModalVisible(true);
    loadChoices();
    setFormData({
      medicationID: unparsedMedData.medicationID,
      prescriptionName: unparsedMedData.prescriptionName,
      prescriptionListID: unparsedMedData.prescriptionListID,
      dosage: unparsedMedData.dosage,
      administerTime: admStrToTime(unparsedMedData.administerTime),
      instruction: unparsedMedData.instruction,
      startDateTime: new Date(unparsedMedData.startDateTime),
      endDateTime: unparsedMedData.endDateTime
        ? new Date(unparsedMedData.endDateTime)
        : null,
      prescriptionRemarks: unparsedMedData.prescriptionRemarks,
    });
  };

  const admStrToTime = (admStr) =>
    admStr.split(',').map((item) => new Date(convertTimeMilitary(item)));

  const handleModalSubmitEdit = (medData) =>
    saveCourse(() =>
      updatePatientMedicationV1(
        patientID,
        {
          ...medData,
          administerTime: convertAdmTimeToMilitary(medData.administerTime),
        },
        currentUserId(user),
      ),
    );

  const handleDeleteMedication = (medID) => {
    if (courseSaving.current || courseUncertain) {
      return;
    }
    const unparsedMedData = originalUnparsedData.find(
      (x) =>
        String(x.medicationID) === String(medID) &&
        String(x.patientID) === String(patientID),
    );
    if (!unparsedMedData) {
      return;
    }

    Alert.alert(
      'Are you sure you wish to delete this medication?',
      `Medication: ${unparsedMedData.prescriptionName}\nTime: ${formatAdmString(
        unparsedMedData.administerTime,
      )}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'OK', onPress: () => deleteMedication(medID) },
      ],
    );
  };

  const deleteMedication = (medID) =>
    saveCourse(() =>
      deletePatientMedicationV1({ patientID, medicationID: medID }),
    );

  const formatAdmString = (timeString) =>
    timeString
      .split(',')
      .map((item) => formatMilitaryToAMPM(item))
      .join(', ');

  const onClickProfile = () => {
    navigation.navigate(routes.PATIENT_PROFILE, { id: patientID });
  };

  const convertAdmTimeToMilitary = (admTimeArray) =>
    admTimeArray.map((item) => formatTimeHM24(new Date(item), false)).join(',');

  const getTableRowData = () =>
    data.map((item) =>
      Object.entries(item).map(([key, value]) => {
        if (key.toLowerCase().includes('date')) {
          return formatDate(new Date(value), true);
        }
        if (key.toLowerCase().includes('time')) {
          return formatTimeAMPM(new Date(value));
        }
        return String(value);
      }),
    );

  const getTableHeaderData = () =>
    data.length > 0
      ? [
          'ID',
          ...Object.keys(data[0])
            .filter((x) => x !== 'medID')
            .map(
              (item) =>
                'Prescription ' +
                item.split('med')[1].replace(/([a-z])([A-Z])/g, '$1 $2'),
            ),
        ]
      : null;

  const onClickAdminister = (index) => {
    const tempData = data[index];
    if (!tempData.nameResolved) {
      Alert.alert(
        'Drug name unavailable',
        'Reload the medication catalogue before recording this dose.',
      );
      return;
    }
    confirmAndLogMedicationAdministration({
      user,
      patientID,
      patientName: patientData.preferredName,
      medName: tempData.medName,
      medDosage: tempData.medDosage,
      medTime: tempData.medTime,
      caregiverId: assignedCaregiverId,
      tempCaregiverId,
      formatTime: formatTimeAMPM,
      onRecorded: refreshMedData,
    });
  };

  courseEditorHandlers.current = {
    add: handleOnClickAddMedication,
    edit: handleEditMedication,
  };
  const requestedEditor = props.route.params?.courseEditor;
  useEffect(() => {
    if (
      !requestedEditor ||
      isLoading ||
      isError ||
      courseReadSnapshot?.patientId !== String(patientID) ||
      courseReadSnapshot?.generation !== readGeneration.current
    )
      return;
    const key = JSON.stringify([patientID, requestedEditor]);
    if (handledCourseEditor.current === key) return;
    if (String(patientData.patientID ?? patientData.id) !== String(patientID))
      return;
    handledCourseEditor.current = key;
    navigation.setParams?.({ courseEditor: undefined });
    if (
      String(user?.roleName || user?.role || '').toUpperCase() !== 'SUPERVISOR'
    )
      return;
    if (requestedEditor.mode === 'add') courseEditorHandlers.current.add();
    else if (
      requestedEditor.mode === 'edit' &&
      originalUnparsedData.some(
        (row) =>
          String(row.medicationID) === String(requestedEditor.medicationId) &&
          String(row.patientID) === String(patientID),
      )
    )
      courseEditorHandlers.current.edit(requestedEditor.medicationId);
    else
      Alert.alert(
        'Course unavailable',
        'Reload this patient before editing the course.',
      );
  }, [
    requestedEditor,
    patientID,
    patientData,
    originalUnparsedData,
    isLoading,
    isError,
    courseReadSnapshot,
    user,
    navigation,
  ]);

  return isLoading ? (
    <ActivityIndicator visible />
  ) : (
    <View style={styles.container}>
      {!canRecordMedication(user) ? (
        <View>
          <AppText>{medicationPermissionMessage}</AppText>
        </View>
      ) : null}
      <View style={{ justifyContent: 'space-between' }}>
        <View style={{ alignSelf: 'center', marginTop: 15, maxHeight: 120 }}>
          {!isEmptyObject(patientData) ? (
            <ProfileNameButton
              testID={`${testID}_profileNameButton`}
              profilePicture={patientData.profilePicture}
              profileLineOne={patientProfileLines(patientData).line1}
              profileLineTwo={patientProfileLines(patientData).line2}
              handleOnPress={onClickProfile}
              isPatient
              isVertical={false}
              size={90}
            />
          ) : (
            <AppText>Patient information unavailable. Tap Refresh.</AppText>
          )}
        </View>
        <View>
          <SearchFilterBar
            originalList={originalData}
            setList={setData}
            SEARCH_OPTIONS={['Medication']}
            FIELD_MAPPING={{
              Medication: 'medName',
              'Start Date': 'medStartSort',
              'End Date': 'medEndSort',
              'Medication Time': 'medTime',
            }}
            // The first option is the default sort, and date sorts start
            // newest first: the latest course is on top (SP(m) 17.14).
            SORT_OPTIONS={[
              'Start Date',
              'End Date',
              'Medication',
              'Medication Time',
            ]}
            FILTER_OPTIONS={['Medication Time', 'Start Date', 'End Date']}
            filterOptionDetails={{
              'Medication Time': {
                type: 'time',
                options: { min: {}, max: {} },
                isFilter: true,
              },
              'Start Date': {
                type: 'date',
                options: { min: {}, max: {} },
                isFilter: true,
              },
              'End Date': {
                type: 'date',
                options: { min: {}, max: {} },
                isFilter: true,
              },
            }}
            datetime={datetime}
            setDatetime={setDatetime}
            sort={sort}
            setSort={setSort}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            initializeData={isDataInitialized}
            onInitialize={() => setIsDataInitialized(false)}
            itemType="medications"
            itemCount={data.length}
            displayMode={displayMode}
            setDisplayMode={setDisplayMode}
            DISPLAY_MODES={['rows', 'table']}
          />
        </View>
      </View>
      {displayMode === 'rows' ? (
        <FlatList
          onTouchStart={() => Keyboard.dismiss()}
          onScrollBeginDrag={() => setIsScrolling(true)}
          onScrollEndDrag={() => setIsScrolling(false)}
          // No pull-to-refresh: testers reloaded the page by accident while
          // scrolling (SP(m) 17.14). Use the Refresh button instead.
          style={{ flex: 1 }}
          ListEmptyComponent={() =>
            noDataMessage(
              statusCode,
              isLoading,
              isError,
              'No medications found',
              true,
            )
          }
          data={data}
          keyboardShouldPersistTaps="handled"
          keyExtractor={(item) =>
            `${item.medID}-${new Date(item.medTime).getTime()}`
          }
          renderItem={({ item }) => (
            <Swipeable
              setIsScrolling={setIsScrolling}
              onSwipeRight={() => handleDeleteMedication(item.medID)}
              onSwipeLeft={() => handleEditMedication(item.medID)}
              underlay={<EditDeleteUnderlay />}
              item={
                <TouchableOpacity
                  style={styles.medContainer}
                  activeOpacity={1}
                  disabled={!isScrolling}
                >
                  <MedicationItem
                    medID={item.medID}
                    patientID={patientID}
                    patientName={patientData.preferredName}
                    medName={item.medName}
                    medDosage={item.medDosage}
                    medTime={item.medTime}
                    medNote={item.medNote}
                    medStartDate={item.medStartDate}
                    medEndDate={item.medEndDate}
                    medRemarks={item.medRemarks}
                    caregiverId={assignedCaregiverId}
                    tempCaregiverId={tempCaregiverId}
                    onRecorded={refreshMedData}
                    onEdit={() => handleEditMedication(item.medID)}
                    onDelete={() => handleDeleteMedication(item.medID)}
                  />
                </TouchableOpacity>
              }
            />
          )}
        />
      ) : (
        <View style={{ flex: 1, marginBottom: 20, marginHorizontal: 40 }}>
          <DynamicTable
            headerData={getTableHeaderData()}
            rowData={getTableRowData()}
            widthData={[200, 200, 200, 200, 270, 270, 300]}
            screenName={'patient medication'}
            onClickEdit={handleEditMedication}
            onClickDelete={handleDeleteMedication}
            noDataMessage={noDataMessage(
              statusCode,
              isLoading,
              isError,
              'No medications found',
              false,
            )}
            customColumns={
              canRecordMedication(user)
                ? [
                    {
                      btnTitle: 'Log',
                      colTitle: 'Log medication administration',
                      onPress: onClickAdminister,
                      color: 'green',
                      width: 300,
                    },
                  ]
                : []
            }
            edit
            del
          />
        </View>
      )}
      <View style={[styles.addBtn, styles.buttonRow]}>
        <AddButton
          title="Refresh"
          iconName="refresh"
          testID="patient_medication_refresh"
          containerStyle={{ flex: 0, marginTop: 0, marginRight: 16 }}
          onPress={refreshMedData}
        />
        {/* TODO(backend, SP(m) 17.14): adding a drug that the patient had in an
            ENDED course (e.g. paracetamol) is rejected as "existing medication".
            The duplicate check is in the Medication service, not the app: it
            should only compare against courses that overlap the new dates. */}
        <AddButton
          title="Add Medication"
          testID="patient_medication_add"
          containerStyle={{ flex: 0, marginTop: 0 }}
          onPress={handleOnClickAddMedication}
        />
      </View>
      {courseUncertain && (
        <AppText>
          Medication change unconfirmed. Check the records with the staging team
          before making another change.
        </AppText>
      )}
      <AddPatientMedicationModal
        prescriptionChoices={prescriptionChoices}
        catalogueError={catalogueError}
        onRetryCatalogue={loadChoices}
        isSaving={isSavingCourse}
        isUncertain={courseUncertain}
        showModal={isModalVisible}
        modalMode={modalMode}
        formData={formData}
        setFormData={setFormData}
        onClose={() => setIsModalVisible(false)}
        onSubmit={
          modalMode === 'add' ? handleModalSubmitAdd : handleModalSubmitEdit
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  medContainer: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  addBtn: { paddingVertical: 8 },
  buttonRow: { flexDirection: 'row', justifyContent: 'center' },
});

export default PatientMedicationScreen;
