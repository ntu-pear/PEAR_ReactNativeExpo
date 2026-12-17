// Base
import React, { useState, useEffect, useCallback } from 'react';
import {
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  Pressable,
  View,
  TouchableOpacity,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { FlatList } from 'native-base';
import { format } from 'date-fns';

// APIs
import highlightApi from 'app/api/highlight';
import patientApi from 'app/api/patient';

// Configs
import { Platform } from 'react-native';
import {
  palette,
  fonts,
  radius,
  shadow,
  layout,
  highlightTypeColors,
} from 'app/config/theme';

// Components
import HighlightsCard from 'app/components/HighlightsCard';
import Dropdown from 'app/components/ui/Dropdown';

// Icon + colour per highlight type
const TYPE_STYLE = {
  All: ['format-list-bulleted', 'all'],
  Prescription: ['file-document-outline', 'prescription'],
  Medication: ['pill', 'medication'],
  Allergy: ['alert-outline', 'allergy'],
  ActivityExclusion: ['cancel', 'exclusion'],
  Vital: ['heart-pulse', 'vital'],
  Problem: ['alert-circle-outline', 'problem'],
  MedicalHistory: ['file-outline', 'records'],
};
const typeKey = (value) => (Array.isArray(value) ? value[0] : value);

function PatientDailyHighlights() {
  // State controlling whether modal is visible or not
  const [modalVisible, setModalVisible] = useState(true); //set as true if want to display highlight page on start

  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [statusCode, setStatusCode] = useState();

  // highlightsData is all data pulled from backend, filteredData is data displayed
  const [highlightsData, setHighlightsData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [isRetry, setIsRetry] = useState(false);

  // searchValue for SearchBar, filterValue for DropDownPicker
  const [searchValue, setSearchValue] = useState('');
  // Closed height of the search/filter row; the list sits just below it.
  const [filterRowHeight, setFilterRowHeight] = useState(null);
  const [filterValue, setFilterValue] = useState('All');

  // new API v1 type values
  const [dropdownItems, setDropdownItems] = useState([
    { label: 'All', value: 'All' },
    { label: 'New prescription', value: 'Prescription' },
    { label: 'New medication', value: 'Medication' },
    { label: 'New allergy', value: 'Allergy' },
    { label: 'New activity exclusion', value: 'ActivityExclusion' },
    { label: 'New abnormal vital', value: ['Vital', 'AbnormalVital'] },
    { label: 'New problem', value: 'Problem' },
    { label: 'New medical records', value: 'MedicalHistory' },
  ]);

  const navigation = useNavigation();

  // useFocusEffect runs when user navigates to PatientDailyHighlights from another page
  // referencing: https://reactnavigation.org/docs/use-focus-effect/
  useFocusEffect(
    React.useCallback(() => {
      // Fetch data from highlights api
      getAllHighlights();
      // Reset searchValue and filterValue when user navigates away
      setSearchValue('');
      setFilterValue('All');
    }, []),
  );

  useEffect(() => {
    if (isRetry) {
      getAllHighlights();
      setSearchValue('');
      setFilterValue('All');
    }
  }, [isRetry]);

  // Helper function to pick first non-empty value from object
  const pickFirstFrom = useCallback((obj, ...paths) => {
    for (const path of paths) {
      const val = obj?.[path];
      if (val) return String(val).trim();
    }
    return '';
  }, []);

  // Memoize aggregation function to prevent unnecessary recalculations
  const aggregateHighlightsByType = useCallback((highlights) => {
    return highlights.map((highlight) => {
      const aggregated = {};

      highlight.highlights.forEach((h) => {
        if (!aggregated[h.highlightType]) {
          aggregated[h.highlightType] = { ...h, count: 1 };
        } else {
          aggregated[h.highlightType].count += 1;
        }
      });

      return {
        ...highlight,
        highlights: Object.values(aggregated),
      };
    });
  }, []);

  // Using the new API v1 with optimizations
  const getAllHighlights = useCallback(async () => {
    setIsLoading(true);
    setIsError(false);

    try {
      // Call the new API endpoint that returns ALL patients' highlights
      const response = await highlightApi.getAllHighlights();

      if (!response.ok) {
        setIsLoading(false);
        setIsError(true);
        setIsRetry(true);
        setStatusCode(response.status);
        return;
      }

      // Response is an array of highlights
      const allHighlights = Array.isArray(response.data) ? response.data : [];

      // Filter out deleted highlights (staging can return "1", 1, "0", or 0)
      const activeHighlights = allHighlights.filter(
        (h) => h.IsDeleted !== '1' && h.IsDeleted !== 1 && h.IsDeleted !== true,
      );

      console.log('[HIGHLIGHTS] Active highlights:', activeHighlights.length);

      // TODO(backend, SP(m) 17.01 / CG(m) 10.01): Highlights are slow to show
      // because the highlight API returns only PatientId, so the app must read
      // every patient's record (below) just to get the name and photo. Returning
      // name/preferred name/photo with each highlight would remove these calls.
      // Get unique patient IDs from highlights
      const uniquePatientIds = [
        ...new Set(activeHighlights.map((h) => h.PatientId)),
      ];

      // Use Promise.allSettled for better error handling
      const patientDetailsResponses = await Promise.allSettled(
        uniquePatientIds.map((id) => patientApi.readPatientV1(id)),
      );

      const patientDetailsMap = {};
      patientDetailsResponses.forEach((result, index) => {
        if (
          result.status === 'fulfilled' &&
          result.value.ok &&
          result.value.data
        ) {
          const patientId = uniquePatientIds[index];
          const p = result.value.data.data || result.value.data;

          const firstName = pickFirstFrom(
            p,
            'firstname',
            'firstName',
            'givenname',
            'givenName',
          );
          const lastName = pickFirstFrom(
            p,
            'lastname',
            'lastName',
            'familyname',
            'familyName',
            'surname',
          );
          const preferred = pickFirstFrom(
            p,
            'preferredName',
            'preferredname',
            'nickname',
          );
          const fullName = pickFirstFrom(
            p,
            'name',
            'fullname',
            'fullName',
            'displayname',
            'displayName',
          );

          let displayName = '';
          if (preferred) {
            displayName = preferred;
          } else if (fullName) {
            displayName = fullName;
          } else if (firstName && lastName) {
            displayName = `${firstName} ${lastName}`.trim();
          } else if (firstName) {
            displayName = firstName;
          } else if (lastName) {
            displayName = lastName;
          }

          patientDetailsMap[patientId] = {
            firstName,
            lastName,
            displayName,
            photo: p.profilePicture || p.profilepicture || p.photo || null,
          };
        }
      });

      const groupedByPatient = activeHighlights.reduce((acc, h) => {
        const patientId = h.PatientId;
        if (!acc[patientId]) {
          const patientDetails = patientDetailsMap[patientId] || {};
          const patientName =
            patientDetails.displayName || `Patient ${patientId}`;

          acc[patientId] = {
            patientInfo: {
              patientId,
              patientName,
              patientPhoto: patientDetails.photo || null,
            },
            highlights: [],
          };
        }

        // Transform staging API response to UI format
        // Staging API provides: HighlightTypeId, HighlightText, highlight_type_code, highlight_type_name
        // UI expects: highlightType (string), highlightJson (JSON string)

        // Map staging type codes to UI type strings
        const stagingTypeToUIType = {
          VITAL: 'Vital',
          ABNORMAL_VITAL: 'AbnormalVital',
          PRESCRIPTION: 'Prescription',
          MEDICATION: 'Medication',
          ALLERGY: 'Allergy',
          ACTIVITY_EXCLUSION: 'ActivityExclusion',
          PROBLEM: 'Problem',
          MEDICAL_HISTORY: 'MedicalHistory',
        };

        const highlightType =
          stagingTypeToUIType[h.highlight_type_code?.toUpperCase()] ||
          h.highlight_type_name ||
          'Highlight';

        // Wrap HighlightText in JSON format for consistent parsing in UI components
        const highlightJson = JSON.stringify({
          text: h.HighlightText || '',
          ...(h.additional_fields || {}),
        });

        acc[patientId].highlights.push({
          highlightID: h.Id,
          highlightType: highlightType,
          highlightJson: highlightJson,
          // Staging API uses CreatedDate/ModifiedDate instead of StartDate/EndDate
          startDate: h.CreatedDate,
          endDate: h.ModifiedDate,
        });

        return acc;
      }, {});

      const transformedData = Object.values(groupedByPatient);
      const aggregatedData = aggregateHighlightsByType(transformedData);

      setHighlightsData(aggregatedData);
      setFilteredData(aggregatedData);
      setIsLoading(false);
      setStatusCode(response.status);
      setIsError(false);
      setIsRetry(false);
    } catch (error) {
      console.error('[HIGHLIGHTS] Error:', error);
      setIsLoading(false);
      setIsError(true);
      setStatusCode(500);
    }
  }, [pickFirstFrom, aggregateHighlightsByType]);

  // Filter data when either searchValue or filterValue changes
  useEffect(() => {
    const dataAfterSearch = highlightsData.filter((item) =>
      item.patientInfo.patientName
        .toLowerCase()
        .includes(searchValue.toLowerCase()),
    );

    let dataAfterFilter = highlightsData;

    if (filterValue && filterValue !== 'All' && filterValue.length > 0) {
      const filterArray = Array.isArray(filterValue)
        ? filterValue.flat()
        : [filterValue];

      dataAfterFilter = highlightsData.filter((item) =>
        item.highlights.some((h) => filterArray.includes(h.highlightType)),
      );
    }

    const data = dataAfterSearch.filter((value) =>
      dataAfterFilter.includes(value),
    );

    setFilteredData(data);
  }, [highlightsData, searchValue, filterValue]);

  const handlePullToRefresh = useCallback(async () => {
    await getAllHighlights();
  }, [getAllHighlights]);

  const noDataMessage = useCallback(() => {
    if (isLoading) {
      return <></>;
    }

    // Display error message if API request fails
    let message = '';
    if (isError) {
      if (statusCode === 401) {
        message = 'Error: User not Authenticated';
      } else if (statusCode >= 500) {
        message = 'Server is down. Please try again later.';
      } else {
        message = 'This information could not be loaded. Please try again.';
      }
    }
    // Empty state: original pear logo + message
    return (
      <View style={styles.empty} accessibilityLabel="Text">
        {isError ? null : (
          <Image
            source={require('../assets/pear_v2.png')}
            style={styles.emptyLogo}
            resizeMode="contain"
          />
        )}
        <Text style={[styles.emptyText, isError ? styles.emptyError : null]}>
          {isError ? message : 'Nothing to highlight today'}
        </Text>
      </View>
    );
  }, [isLoading, isError, statusCode]);

  const renderHighlightItem = useCallback(
    ({ item }) => (
      <HighlightsCard
        item={item}
        navigation={navigation}
        setModalVisible={setModalVisible}
      />
    ),
    [navigation],
  );

  const keyExtractor = useCallback(
    (item) => String(item.patientInfo.patientId),
    [],
  );

  const closeModal = useCallback(() => {
    setModalVisible(false);
    setSearchValue('');
    setFilterValue('All');
  }, []);

  const openModal = useCallback(() => {
    setModalVisible(true);
    setSearchValue('');
    setFilterValue('All');
  }, []);

  return (
    <>
      <TouchableOpacity
        onPress={openModal}
        testID={'highlightsButton'}
        style={styles.trigger}
        accessibilityRole="button"
        accessibilityLabel="Daily Highlights"
      >
        {/* Feedback icon (dark speech bubble with "!") opens Daily Highlights */}
        <MaterialIcons name="feedback" size={26} color={palette.text2} />
        {highlightsData.length > 0 ? (
          <View style={styles.iconNumber}>
            <Text style={styles.iconNumberText}>{highlightsData.length}</Text>
          </View>
        ) : null}
      </TouchableOpacity>
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
        statusBarTranslucent
        testID="highlightsModal"
      >
        <Pressable style={styles.centeredView} onPress={closeModal}>
          <Pressable
            style={styles.modalView}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text style={styles.modalHeaderText}>Daily Highlights</Text>
                <Text style={styles.modalDate}>
                  {format(new Date(), 'EEE, d MMM yyyy')}
                </Text>
              </View>
              <Pressable
                style={styles.buttonClose}
                onPress={closeModal}
                testID="highlightsCloseButton"
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <MaterialIcons name="close" size={22} color={palette.text2} />
              </Pressable>
            </View>
            {/* The filter row floats over the list so opening the type dropdown
                overlays the highlights instead of pushing them down. The menu
                stays inside the row's own bounds, so it is still tappable on
                Android. */}
            <View style={styles.body}>
            <View
              style={styles.searchBarDropDownView}
              onLayout={(e) => {
                // Keep the closed height: an open menu makes the row taller.
                const h = Math.round(e.nativeEvent.layout.height);
                setFilterRowHeight((prev) => (prev ? Math.min(prev, h) : h));
              }}
            >
              <View style={[styles.flex, styles.search]}>
                <MaterialIcons name="search" size={20} color={palette.muted} />
                <TextInput
                  style={styles.searchInput}
                  value={searchValue}
                  onChangeText={setSearchValue}
                  placeholder="Search"
                  placeholderTextColor={palette.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.flexGap} />
              <Dropdown
                testID="dropdownPicker"
                style={[styles.flex, styles.typeSelect]}
                value={filterValue}
                options={dropdownItems.map((item) => {
                  const [icon, colorKey] =
                    TYPE_STYLE[typeKey(item.value)] || TYPE_STYLE.All;
                  const c = highlightTypeColors[colorKey];
                  return {
                    ...item,
                    icon,
                    iconBg: c.bg,
                    iconColor: c.fg,
                  };
                })}
                onChange={setFilterValue}
                placeholder="Select Filter"
              />
            </View>
            <FlatList
              w="100%"
              style={[styles.list, { marginTop: (filterRowHeight || 60) + 20 }]}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={true}
              data={filteredData}
              keyExtractor={keyExtractor}
              onRefresh={handlePullToRefresh}
              refreshing={isLoading}
              ListEmptyComponent={noDataMessage}
              renderItem={renderHighlightItem}
              testID="flatList"
              removeClippedSubviews={Platform.OS === 'android'}
              maxToRenderPerBatch={10}
              windowSize={10}
              initialNumToRender={10}
              scrollEnabled={true}
            />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: palette.scrim,
    padding: 24,
  },
  modalView: {
    backgroundColor: palette.surface,
    borderRadius: radius.dialog,
    padding: 28,
    height: Platform.OS === 'web' ? '70%' : '66%',
    width: Platform.OS === 'web' ? '65%' : '76%',
    maxWidth: 760,
    ...shadow.dialog,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start' },
  headerText: { flex: 1, paddingRight: 12 },
  buttonClose: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    borderRadius: 12,
    backgroundColor: palette.fieldFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeaderText: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: palette.text,
  },
  modalDate: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: palette.text3,
    marginTop: 8,
  },
  body: { flex: 1, marginTop: 20 },
  searchBarDropDownView: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    zIndex: 10,
    elevation: 10,
  },
  flex: { flex: 1 },
  flexGap: { width: 12 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    height: layout.inputHeight - 4,
    borderRadius: radius.input,
    backgroundColor: palette.fieldFill,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: palette.text,
  },
  typeSelect: { marginBottom: 0 },
  list: {
    flex: 1,
    borderRadius: radius.card,
    backgroundColor: palette.background,
  },
  listContent: { flexGrow: 1, padding: 12 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyLogo: {
    width: 84,
    height: 126,
    tintColor: palette.text2,
    marginBottom: 16,
  },
  emptyText: { fontFamily: fonts.semibold, fontSize: 20, color: palette.text },
  emptyError: { fontSize: 16, color: palette.danger, textAlign: 'center' },
  trigger: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconNumberText: {
    color: palette.white,
    fontSize: 10,
    fontFamily: fonts.bold,
  },
  iconNumber: {
    borderRadius: 11,
    height: 22,
    minWidth: 22,
    backgroundColor: palette.now,
    borderColor: palette.white,
    borderWidth: 2,
    position: 'absolute',
    top: 0,
    right: -2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default PatientDailyHighlights;
