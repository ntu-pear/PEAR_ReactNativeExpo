// Libs
import React, { useContext, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, Alert, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import * as fav from 'app/utility/favorites';

// API
import scheduleApi from 'app/api/schedule';
import patientApi from 'app/api/patient';
import userApi from 'app/api/user';
import AuthContext from 'app/auth/context';
import { centreDay } from 'app/utility/centreClock';
import { weekMonday, shiftDay } from 'app/utility/careReadResults';
import { calendarDay, calendarDate } from 'app/utility/dashboardTimeline';
import { loadDashboardPatients } from 'app/utility/dashboardPatients';
import { enrichPatientsWithStaffNames } from 'app/utility/patientStaffNames';

// Configurations
import { palette, fonts, radius } from 'app/config/theme';
import routes from 'app/navigation/routes';

// Components
import SearchFilterBar from 'app/components/redesign/SearchFilterBar';
import ActivityIndicator from 'app/components/ActivityIndicator';
import FloatingButtons from 'app/components/ui/FloatingButtons';
import ScheduleDateRow from 'app/components/schedule/ScheduleDateRow';
import ScheduleTimeline from 'app/components/schedule/ScheduleTimeline';
import PatientAgenda from 'app/components/schedule/PatientAgenda';

// Utilities
import {
  isEmptyObject,
  noDataMessage,
  sortFilterInitialState,
  isSunday,
  isMonday,
} from 'app/utility/miscFunctions';
import {
  getScheduleDayValue,
  parseScheduleDay,
} from 'app/utility/parseScheduleString';

function DashboardScreen({ navigation }) {
  const { user } = useContext(AuthContext) || {};
  const readGeneration = useRef(0);
  // Patients in the current scope, so rows without activities still show.
  const scopePatients = useRef([]);
  const refreshRef = useRef(null);
  useEffect(
    () => () => {
      readGeneration.current += 1;
    },
    [user],
  );
  // View modes user can switch between (displayed as tab on top)
  const VIEW_MODES = {
    'My Patients': 'myPatients',
    'All Patients': 'allPatients',
  };

  // Options for user to search by
  const SEARCH_OPTIONS = ['Full Name', 'Preferred Name'];

  // Sort options based on view mode
  const SORT_OPTIONS = {
    myPatients: ['Full Name', 'Preferred Name', 'Patient Start Date'],
    allPatients: [
      'Full Name',
      'Preferred Name',
      'Patient Start Date',
      'Caregiver',
    ],
  };

  // Filter options based on view mode
  const FILTER_OPTIONS = {
    myPatients: ['Activity Type', 'Patient Start Date', 'Activity Time'],
    allPatients: [
      'Caregiver',
      'Patient Start Date',
      'Activity Type',
      'Patient Start Date',
      'Activity Time',
    ],
  };

  // Mapping between sort/filter/search names and the respective field in the patient data retrieved from the backend
  const FIELD_MAPPING = {
    'Full Name': 'patientFullName',
    'Preferred Name': 'patientPreferredName',
    Caregiver: 'patientCaregiverName',
    'Patient Start Date': 'patientStartDate',
    'Activity Type': 'activityTitle',
    'Activity Time': 'startTime',
  };

  // Ref used to programmatically scroll to top of list
  const scheduleRef = useRef(null);

  // API call related stated
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [, setIsRetry] = useState(false);
  const [statusCode, setStatusCode] = useState(200);
  const [isReloadSchedule, setIsReloadSchedule] = useState(false);

  // Patient data related states
  const [isDataInitialized, setIsDataInitialized] = useState(false);
  const [patientInfo, setPatientInfo] = useState({});
  const [originalScheduleWeekly, setOriginalScheduleWeekly] = useState({}); // weekly schedule
  const [originalSchedule, setOriginalSchedule] = useState([]); // day schedule without sort, search, filter
  const [schedule, setSchedule] = useState([]); // day schedule after sort, search, filter
  const [patientCountInfo, setPatientCountInfo] = useState({}); // list of patients for each caregiver (differentiated by patient status)
  const [viewMode, setViewMode] = useState('myPatients'); // myPatients, allPatients
  const [selectedDate, setSelectedDate] = useState(() =>
    calendarDate(centreDay()),
  );

  // Search related states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOption, setSearchOption] = useState('Full Name');

  // Sort/filter related states
  const [sort, setSort] = useState(sortFilterInitialState);
  const [dropdown, setDropdown] = useState(sortFilterInitialState);
  const [datetime, setDatetime] = useState(sortFilterInitialState);
  const [clockNow, setClockNow] = useState(() => new Date());
  // 'timeline' (all patients against a time ruler) | 'patient' (list + agenda)
  const [layoutMode, setLayoutMode] = useState('timeline');
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [showFavOnly, setShowFavOnly] = useState(false);

  // Filter details related state
  // Details of filter options
  // --------------------------
  // type - chip | dropdown | autocomplete (what kind of UI/component to use to display the filter)
  // options - {} | custom dict that maps options for filtering to corresponding values in the patient data
  //                e.g.: {'Active': true, 'Inactive': false, 'All': undefined} for filter corresponding to isActive
  //                      where 'Active' filter option corresponds to isActive=true etc.
  // isFilter - whether the filter is actually to be used for filtering,
  //            since some filters like patient status may be used to make an API call instead of normal filtering
  // --------------------------
  const [filterOptionDetails, setFilterOptionDetails] = useState({
    Caregiver: {
      type: 'dropdown',
      options: {},
      isFilter: true,
    },
    'Patient Start Date': {
      type: 'date',
      options: { min: {}, max: {} },
      isFilter: true,
    },
    'Activity Type': {
      type: 'dropdown',
      options: {},
      isFilter: false,
      nestedFilter: 'activities',
      // Sort & filter dialog: group by legend category, rename "All"
      grouping: 'activityCategory',
      allLabel: 'All activities',
    },
    'Activity Time': {
      type: 'time',
      options: { min: {}, max: {}, date: selectedDate },
      isFilter: false,
      nestedFilter: 'activities',
    },
  });

  // Refresh schedule when new user requests refresh
  useFocusEffect(
    React.useCallback(() => {
      if (isReloadSchedule) {
        refreshRef.current();
        setIsReloadSchedule(false);
      }
    }, [isReloadSchedule]),
  );

  useFocusEffect(
    React.useCallback(() => {
      let mounted = true;
      (async () => {
        const list = await fav.getAll();
        if (mounted) {
          setFavoriteIds(new Set(list.map(String)));
        }
      })();
      return () => {
        mounted = false;
      };
    }, []),
  );

  // Refresh schedule from backend when user switches between 'My Patients' and 'All Patients'
  useEffect(() => {
    refreshRef.current({ mode: viewMode, authUser: user });
  }, [viewMode, user]);

  useEffect(() => {
    updateSchedule({ tempSelectedDate: selectedDate });
    setIsDataInitialized(true);
  }, [selectedDate]);

  useEffect(() => {
    (async () => {
      const list = await fav.getAll();
      setFavoriteIds(new Set(list.map(String)));
    })();
  }, []);

  // Update activity list when weekly schedule is refreshed
  useEffect(() => {
    setFilterOptionDetails((prevState) => ({
      ...prevState,
      'Activity Type': {
        ...prevState['Activity Type'],
        options: getActivityList({ ...originalScheduleWeekly }),
      },
    }));
  }, [originalScheduleWeekly]);

  useEffect(() => {
    const interval = setInterval(() => setClockNow(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  // Set screen to loading wheel when retrieving schedule from backend
  // Note: Once the data is retrieved from backend, setIsLoading is set to false momentarily so SearchFilterBar can render and initialize data
  const refreshSchedule = async ({ mode = viewMode, authUser = user } = {}) => {
    const generation = ++readGeneration.current;
    setIsLoading(true);
    setIsError(false);
    setIsRetry(false);
    setPatientInfo([]);
    setOriginalScheduleWeekly({});
    setOriginalSchedule([]);
    setSchedule([]);
    // Start the weekly schedule read now, alongside the patient (and caregiver
    // name) reads, instead of after them: it does not depend on them, and the
    // wait was most of the Dashboard load time (SP(m) 17.01/17.02).
    // Only for the roles loadDashboardPatients accepts, so an unsupported
    // account still makes no schedule request.
    const role = String(
      authUser?.roleName || authUser?.role || '',
    ).toUpperCase();
    const scheduleRequest = [
      'SUPERVISOR',
      'CAREGIVER',
      'DOCTOR',
      'GUARDIAN',
    ].includes(role)
      ? Promise.resolve().then(() => scheduleApi.getPatientWeeklySchedule())
      : null;
    scheduleRequest?.catch(() => {}); // handled when awaited in getSchedule
    try {
      let patients = await loadDashboardPatients({
        api: patientApi,
        mode,
        user: authUser,
      });
      if (mode === 'allPatients') {
        try {
          patients = await enrichPatientsWithStaffNames({
            patients,
            patientApi,
            userApi,
          });
        } catch {
          // Show patients without caregiver names rather than fail the view.
        }
      }
      if (generation !== readGeneration.current) {
        return;
      }
      scopePatients.current = patients;
      setPatientInfo(patients);
      await getSchedule(patients, generation, scheduleRequest);
      if (generation !== readGeneration.current) {
        return;
      }
      if (mode === 'allPatients') {
        await getPatientCountInfo(generation);
      }
      setIsDataInitialized(true);
    } catch (error) {
      if (generation === readGeneration.current) {
        setIsError(true);
        setIsRetry(true);
        setStatusCode(error.status);
      }
    } finally {
      if (generation === readGeneration.current) {
        setIsLoading(false);
      }
    }
  };

  refreshRef.current = refreshSchedule;

  // Fetch schedule for all patients from Scheduler v1
  const getSchedule = async (
    tempPatientInfo = patientInfo,
    generation = readGeneration.current,
    scheduleRequest = null,
  ) => {
    try {
      const response = await (scheduleRequest ||
        scheduleApi.getPatientWeeklySchedule());
      if (generation !== readGeneration.current) {
        return;
      }
      if (response && response.ok && response.data) {
        const scheduleData = response.data.Data || response.data.data || [];
        if (!Array.isArray(scheduleData) || scheduleData.length === 0) {
          setOriginalScheduleWeekly({});
          updateSchedule({ tempScheduleWeekly: {} });
          return;
        }

        parseScheduleData({
          tempPatientInfo,
          tempSchedule: scheduleData,
        });

        setIsError(false);
        setIsRetry(false);
        setStatusCode(response.status);
      } else {
        throw Object.assign(
          new Error('The existing schedule could not be loaded.'),
          { status: response?.status },
        );
      }
    } catch (error) {
      if (generation !== readGeneration.current) {
        return;
      }
      throw error;
    }
  };

  //  Parse weekly schedule
  const parseScheduleData = ({ tempPatientInfo, tempSchedule }) => {
    if (!tempSchedule || tempSchedule.length === 0) {
      setOriginalScheduleWeekly({});
      updateSchedule({ tempScheduleWeekly: {} });
      return;
    }

    const daysOfWeek = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ];
    let tempScheduleWeekly = {};

    tempSchedule.forEach((sched) => {
      let scheduleDate = calendarDate(sched['StartDate']);
      const patientData =
        tempPatientInfo.find(
          (x) =>
            String(x.patientID) === String(sched['PatientID']) ||
            String(x.patientId) === String(sched['PatientID']) ||
            String(x.id) === String(sched['PatientID']),
        ) || {};

      // Skip if patient info cannot be matched
      if (isEmptyObject(patientData)) {
        return;
      }

      let hasAnyActivity = false;

      for (let j = 0; j < daysOfWeek.length; j++) {
        const day = daysOfWeek[j];
        const dailyActivities = getScheduleDayValue(sched, day);
        const parsedActivities = parseScheduleDay(
          dailyActivities,
          scheduleDate,
          sched['PatientID'],
          sched['Name'] ||
            `${patientData.firstName ?? ''} ${patientData.lastName ?? ''}`,
        );

        if (parsedActivities.length > 0) {
          hasAnyActivity = true;
        }

        const scheduleDateStr = calendarDay(scheduleDate);

        if (parsedActivities.length > 0) {
          if (!tempScheduleWeekly[scheduleDateStr]) {
            tempScheduleWeekly[scheduleDateStr] = [];
          }

          const patientDailySchedule = {
            patientID: sched['PatientID'],
            patientName:
              sched['Name'] ||
              `${patientData.firstName ?? ''} ${patientData.lastName ?? ''}`,
            patientStartDate: sched['StartDate'],
            patientFullName: `${patientData.firstName ?? ''} ${
              patientData.lastName ?? ''
            }`,
            patientPreferredName: patientData.preferredName ?? '',
            patientCaregiverName: patientData.caregiverName ?? '',
            patientImage:
              sched['PatientImage'] ||
              sched['patientImage'] ||
              patientData.profilePicture ||
              '',
            activities: parsedActivities,
            date: scheduleDateStr,
          };

          tempScheduleWeekly[scheduleDateStr].push(patientDailySchedule);
        }

        scheduleDate.setDate(scheduleDate.getDate() + 1);
      }

      if (!hasAnyActivity) {
      }
    });

    setOriginalScheduleWeekly(tempScheduleWeekly);
    updateSchedule({ tempScheduleWeekly });
  };

  // Every patient in scope gets a row, matching the Patients tab count.
  // Patients without activities that day show an empty row.
  const withUnscheduledPatients = (dailySchedule, currentDate) => {
    const scheduled = new Set(dailySchedule.map((s) => String(s.patientID)));
    const unscheduled = scopePatients.current
      .filter((p) => !scheduled.has(String(p.patientID ?? p.id)))
      .map((p) => ({
        patientID: p.patientID ?? p.id,
        patientName: p.preferredName || p.fullName || '',
        patientStartDate: p.startDate,
        patientFullName: `${p.firstName ?? ''} ${p.lastName ?? ''}`,
        patientPreferredName: p.preferredName ?? '',
        patientCaregiverName: p.caregiverName ?? '',
        patientImage: p.profilePicture || '',
        activities: [],
        date: currentDate,
      }));
    return [...dailySchedule, ...unscheduled];
  };

  //  Safe updateSchedule using ISO key
  const updateSchedule = ({
    tempScheduleWeekly = originalScheduleWeekly,
    tempSelectedDate = selectedDate,
  }) => {
    try {
      if (!tempScheduleWeekly || typeof tempScheduleWeekly !== 'object') {
        setOriginalSchedule([]);
        setSchedule([]);
        return;
      }

      const currentDate = calendarDay(tempSelectedDate);
      const dailySchedule = withUnscheduledPatients(
        tempScheduleWeekly[currentDate] ?? [],
        currentDate,
      );

      setOriginalSchedule([...dailySchedule]);
      setSchedule([...dailySchedule]);
    } catch (error) {
      Alert.alert(
        'Error',
        'There was an error updating the schedule. Please try again later.',
        [{ text: 'OK' }],
      );
    }
  };

  // Get list of activities from patient data
  const getActivityList = (tempWeeklySchedule = originalScheduleWeekly) => {
    const activities = [];
    Object.keys(tempWeeklySchedule).forEach((day) => {
      tempWeeklySchedule[day].forEach((item) => {
        item.activities.forEach((activity) => {
          if (!activities.includes(activity.activityTitle)) {
            activities.push(activity.activityTitle);
          }
        });
      });
    });
    activities.sort();

    const dictActivities = activities.reduce((acc, currentValue) => {
      acc[currentValue] = currentValue;
      return acc;
    }, {});

    return dictActivities;
  };

  // Retrieve cargivers patient count list from backend
  const getPatientCountInfo = async (generation) => {
    const response = await patientApi.getPatientStatusCountList();
    if (generation !== readGeneration.current) {
      return;
    }

    if (response.ok) {
      setPatientCountInfo(response.data);
      updateCaregiverFilterOptions({ tempPatientCountInfo: response.data });
    }
  };

  // Update filter options for Caregiver filter based on patient count data from backend
  const updateCaregiverFilterOptions = ({
    tempPatientCountInfo = patientCountInfo,
  }) => {
    let caregiverPatientCount = {};
    for (var caregiverID of Object.keys(tempPatientCountInfo)) {
      const caregiverName = tempPatientCountInfo[caregiverID]['fullName'];
      const patientCount = tempPatientCountInfo[caregiverID]['activePatients'];
      caregiverPatientCount[`${caregiverName} (${patientCount})`] =
        caregiverName;
    }

    // console.log('PATIENTS -', 9, 'updateCaregiverFilterOptions', caregiverPatientCount);

    setFilterOptionDetails((prevState) => ({
      ...prevState,
      Caregiver: {
        ...prevState.Caregiver,
        options: caregiverPatientCount,
      },
    }));
  };

  // Handle searching, sorting, and filtering of patient data based on patient status
  // If patient status has been updated, get patient list from api
  // Otherwise filter the list of patients
  const handleSearchSortFilter = async ({
    text,
    tempSelSort,
    tempSelDropdownFilters,
    tempSelDateFilters,
    tempSearchMode,
    setFilteredList,
  }) => {
    setIsLoading(true);

    setFilteredList({
      text: text,
      tempSelSort: tempSelSort,
      tempSelDropdownFilters: tempSelDropdownFilters,
      tempSelDateFilters: tempSelDateFilters,
      tempSearchMode: tempSearchMode,
    });

    setClockNow(new Date());
    setIsLoading(false);
  };

  const handlePreviousDate = () => {
    let previous = new Date(selectedDate.setDate(selectedDate.getDate() - 1));
    setSelectedDate(previous);
    updateSchedule({ tempSelectedDate: previous });
    onToggleSelectedDate(previous);
    setIsDataInitialized(true);
  };

  const handleNextDate = () => {
    let next = new Date(selectedDate.setDate(selectedDate.getDate() + 1));
    setSelectedDate(next);
    updateSchedule({ tempSelectedDate: next });
    onToggleSelectedDate(next);
    setIsDataInitialized(true);
  };

  // When user toggles date, update filter details and selected datetime filter accordingly
  const onToggleSelectedDate = (newDate) => {
    setFilterOptionDetails((prevState) => ({
      ...prevState,
      'Activity Time': {
        ...prevState['Activity Time'],
        options: {
          ...prevState['Activity Time']['options'],
          date: newDate,
        },
      },
    }));

    const minActivityTime = datetime['sel']['Activity Time']['min']
      ? new Date(datetime['sel']['Activity Time']['min'])
      : null;
    const maxActivityTime = datetime['sel']['Activity Time']['max']
      ? new Date(datetime['sel']['Activity Time']['max'])
      : null;

    setDatetime((prevState) => ({
      ...prevState,
      sel: {
        ...prevState['sel'],
        'Activity Time': {
          min: minActivityTime
            ? new Date(
                newDate.setHours(
                  minActivityTime.getHours(),
                  minActivityTime.getMinutes(),
                  0,
                ),
              )
            : null,
          max: maxActivityTime
            ? new Date(
                newDate.setHours(
                  maxActivityTime.getHours(),
                  maxActivityTime.getMinutes(),
                  0,
                ),
              )
            : null,
        },
      },
      tempSel: {
        ...prevState['tempSel'],
        'Activity Time': {
          min: minActivityTime
            ? new Date(
                newDate.setHours(
                  minActivityTime.getHours(),
                  minActivityTime.getMinutes(),
                  0,
                ),
              )
            : null,
          max: maxActivityTime
            ? new Date(
                newDate.setHours(
                  maxActivityTime.getHours(),
                  maxActivityTime.getMinutes(),
                  0,
                ),
              )
            : null,
        },
      },
    }));
  };

  const visibleSchedules = React.useMemo(() => {
    if (!showFavOnly) {
      return schedule || [];
    }
    return (schedule || []).filter((s) =>
      favoriteIds.has(String(s.patientID ?? s.PatientId ?? s.patientId)),
    );
  }, [schedule, showFavOnly, favoriteIds]);

  const handleToggleFavourite = async (patientID) => {
    const list = await fav.toggle(String(patientID));
    setFavoriteIds(new Set(list.map(String)));
  };

  // A date picked from the date row (same path as the old date field).
  const handleSelectDate = (picked) => {
    const next = calendarDate(calendarDay(picked));
    setSelectedDate(next);
    onToggleSelectedDate(next);
  };

  const onClickPatientProfile = (patientID) => {
    navigation.push(routes.PATIENT_PROFILE, { id: patientID });
  };

  const handleOnClickHome = () => {
    const today = calendarDate(centreDay());
    setSelectedDate(today);
    updateSchedule({ tempSelectedDate: today });
    setClockNow(new Date());
    setIsDataInitialized(true);

    setIsReloadSchedule(true);
  };

  const showStartDate = () => {
    return (
      (!isEmptyObject(sort['sel'])
        ? sort['sel']['option']['label'] == 'Patient Start Date'
        : false) ||
      ('Patient Start Date' in datetime['sel']
        ? (datetime['sel']['Patient Start Date']['min'] &&
            datetime['sel']['Patient Start Date']['min'] != null) ||
          (datetime['sel']['Patient Start Date']['max'] &&
            datetime['sel']['Patient Start Date']['max'] != null)
        : false)
    );
  };

  const emptyComponent = (
    <View style={styles.empty}>
      {noDataMessage(
        statusCode,
        isLoading,
        isError,
        'No schedules found',
        true,
      )}
    </View>
  );

  const favouritesButton = (
    <TouchableOpacity
      testID="dashboard_favourites_toggle"
      onPress={() => setShowFavOnly((v) => !v)}
      accessibilityRole="button"
      accessibilityLabel="Favourites only"
      accessibilityState={{ selected: showFavOnly }}
      style={[styles.favButton, showFavOnly ? styles.favButtonOn : null]}
    >
      <MaterialIcons
        name={showFavOnly ? 'star' : 'star-border'}
        size={22}
        color={showFavOnly ? palette.favouriteText : palette.text2}
      />
      <Text
        style={[
          styles.favButtonText,
          showFavOnly ? { color: palette.favouriteText } : null,
        ]}
      >
        Favourites
      </Text>
    </TouchableOpacity>
  );

  const ScheduleView =
    layoutMode === 'patient' ? PatientAgenda : ScheduleTimeline;

  return (
    <>
      {isLoading ? (
        <ActivityIndicator visible />
      ) : (
        <View testID="dashboard" style={styles.screen}>
          <SearchFilterBar
            testID="searchFilter"
            variant="toolbar"
            toolbarRight={favouritesButton}
            favouritesOnly={showFavOnly}
            onFavouritesOnlyChange={setShowFavOnly}
            originalList={originalSchedule}
            setList={setSchedule}
            setIsLoading={setIsLoading}
            initializeData={isDataInitialized}
            onInitialize={() => setIsDataInitialized(false)}
            itemCount={schedule ? schedule.length : null}
            handleSearchSortFilterCustom={handleSearchSortFilter}
            VIEW_MODES={VIEW_MODES}
            viewMode={viewMode}
            setViewMode={setViewMode}
            FIELD_MAPPING={FIELD_MAPPING}
            SORT_OPTIONS={SORT_OPTIONS}
            sort={sort}
            setSort={setSort}
            FILTER_OPTIONS={FILTER_OPTIONS}
            filterOptionDetails={filterOptionDetails}
            dropdown={dropdown}
            setDropdown={setDropdown}
            datetime={datetime}
            setDatetime={setDatetime}
            SEARCH_OPTIONS={SEARCH_OPTIONS}
            searchOption={searchOption}
            setSearchOption={setSearchOption}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
          />
          <ScheduleDateRow
            testID="dashboard"
            date={selectedDate}
            onPrevious={handlePreviousDate}
            onNext={handleNextDate}
            disablePrevious={isMonday(selectedDate)}
            disableNext={isSunday(selectedDate)}
            onSelectDate={handleSelectDate}
            minimumDate={calendarDate(weekMonday(centreDay()))}
            maximumDate={calendarDate(shiftDay(weekMonday(centreDay()), 6))}
            layoutMode={layoutMode}
            onChangeLayout={setLayoutMode}
          />
          <ScheduleView
            ref={scheduleRef}
            rows={visibleSchedules}
            favoriteIds={favoriteIds}
            onToggleFavourite={handleToggleFavourite}
            now={clockNow}
            showCaregiver={viewMode == 'allPatients'}
            showStartDate={showStartDate()}
            onPressPatient={onClickPatientProfile}
            navigation={navigation}
            // No pull-to-refresh: testers kept triggering a full reload while
            // trying to scroll (SP(m) 17.01). The refresh button below replaces it.
            emptyComponent={emptyComponent}
          />
          <FloatingButtons
            testID="dashboard_fab"
            onRefresh={() => refreshSchedule()}
            onTop={() => scheduleRef.current?.scrollToTop()}
            onHome={handleOnClickHome}
          />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  empty: { paddingVertical: 48, alignItems: 'center' },
  favButton: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    paddingHorizontal: 16,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: palette.borderControl,
    backgroundColor: palette.surface,
  },
  favButtonOn: {
    backgroundColor: palette.favouriteTint,
    borderColor: palette.favouriteBorder,
  },
  favButtonText: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: palette.text2,
    marginLeft: 6,
  },
});

export default DashboardScreen;
