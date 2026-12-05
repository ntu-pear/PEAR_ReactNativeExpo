// Libs
import { useState } from 'react';
import { Center, Divider } from 'native-base';
import {
  Text,
  StyleSheet,
  View,
  Platform,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

// Configurations
import colors from 'app/config/redesign/colors';
import typography from 'app/config/redesign/typography';
import { palette, type as typeTokens, radius, layout } from 'app/config/theme';

// Components
import SearchBar from 'app/components/input-components/SearchBar';
import FilterModalCard from 'app/components/redesign/FilterModalCard';
import FilterIndicator from 'app/components/redesign/FilterIndicator';
import TabBar from 'app/components/redesign/TabBar';

// Utilities
import {
  isEmptyObject,
  parseSelectOptions,
  setSecondsToZero,
  sortArray,
  sortFilterInitialState,
} from 'app/utility/miscFunctions';
import DisplayModeComponent from 'app/components/filter-components/DisplayModeComponent';

function SearchFilterBar({
  testID = '',
  originalList = [],
  setList = () => {},
  setIsLoading = () => {},

  initializeData = true,
  onInitialize = () => {},

  applySortFilter = true,
  setApplySortFilter = () => {},

  itemCount = null,
  countRightComponent = null,
  handleSearchSortFilterCustom,

  VIEW_MODES = {},
  viewMode = null,
  setViewMode = () => {},

  FIELD_MAPPING = {},

  sort = sortFilterInitialState,
  setSort = () => {},

  dropdown = sortFilterInitialState,
  setDropdown = () => {},

  chip = sortFilterInitialState,
  setChip = () => {},

  autocomplete = sortFilterInitialState,
  setAutocomplete = () => {},

  datetime = sortFilterInitialState,
  setDatetime = () => {},

  SORT_OPTIONS = {},

  FILTER_OPTIONS = {},
  filterOptionDetails = {},

  SEARCH_OPTIONS = [],
  searchOption = SEARCH_OPTIONS.length == 1 ? SEARCH_OPTIONS[0] : '',
  setSearchOption,
  searchQuery = '',
  setSearchQuery,

  itemType = 'patients',

  displayMode = '',
  setDisplayMode = () => {},
  DISPLAY_MODES = [],
  hideIndicator = false,
  hideSearchBar = false,

  // Redesign (Patient Schedules): 'toolbar' puts search + field switch + sort
  // + filter + toolbarRight (e.g. Favourites) in one row, without the count.
  variant = 'default',
  toolbarRight = null,
  // Optional "Favourites only" switch inside the Sort & filter dialog
  favouritesOnly,
  onFavouritesOnlyChange,
}) {
  // Default state to control modal visibility
  const [modalVisible, setModalVisible] = useState(false);

  const handleSearchSortFilter = ({
    text = searchQuery,
    tempSelSort = sort['tempSel'],
    tempSelDropdownFilters = dropdown['tempSel'],
    tempSelChipFilters = chip['tempSel'],
    tempSelAutocompleteFilters = autocomplete['tempSel'],
    tempSelDatetimeFilters = datetime['tempSel'],
    tempSearchMode = searchOption,
  }) => {
    if (handleSearchSortFilterCustom) {
      handleSearchSortFilterCustom({
        text: text,
        tempSelSort: tempSelSort,
        tempSelDropdownFilters: tempSelDropdownFilters,
        tempSelChipFilters: tempSelChipFilters,
        tempSelAutocompleteFilters: tempSelAutocompleteFilters,
        tempSelDatetimeFilters: tempSelDatetimeFilters,
        tempSearchMode: tempSearchMode,
        setFilteredList,
      });
    } else {
      setFilteredList({
        text: text,
        tempSelSort: tempSelSort,
        tempSelDropdownFilters: tempSelDropdownFilters,
        tempSelChipFilters: tempSelChipFilters,
        tempSelAutocompleteFilters: tempSelAutocompleteFilters,
        tempSelDatetimeFilters: tempSelDatetimeFilters,
        tempSearchMode: tempSearchMode,
      });
      setIsLoading(false);
    }
  };

  // Update list based on search, sort, and filter criteria
  const setFilteredList = ({
    text = searchQuery,
    tempSelSort = sort['tempSel'],
    tempSelDropdownFilters = dropdown['tempSel'],
    tempSelChipFilters = chip['tempSel'],
    tempSelAutocompleteFilters = autocomplete['tempSel'],
    tempSelDatetimeFilters = datetime['tempSel'],
    tempSearchMode = searchOption,
  }) => {
    let filteredList = [...originalList];

    // Search
    if (SEARCH_OPTIONS.length > 0) {
      filteredList = filteredList.filter((item) => {
        const val = item?.[FIELD_MAPPING[tempSearchMode]];
        return String(val ?? '')
          .toLowerCase()
          .includes(String(text ?? '').toLowerCase());
      });
    }

    // Sort
    if (!isEmptyObject(SORT_OPTIONS)) {
      filteredList = sortArray(
        filteredList,
        FIELD_MAPPING[
          isEmptyObject(tempSelSort)
            ? sort['filterOptions'][0]['label']
            : tempSelSort['option']['label']
        ],
        tempSelSort['asc'] != null ? tempSelSort['asc'] : true,
      );
    }

    // Dropdown filters
    for (var filter in tempSelDropdownFilters) {
      if (tempSelDropdownFilters[filter]['label'] != 'All') {
        filteredList = getSubFilteredList(
          filteredList,
          filter,
          'label',
          tempSelDropdownFilters,
        );
      }
    }

    // Autocomplete filters
    for (var filter in tempSelAutocompleteFilters) {
      if (tempSelAutocompleteFilters[filter]['title'] != 'All') {
        filteredList = getSubFilteredList(
          filteredList,
          filter,
          'title',
          tempSelAutocompleteFilters,
        );
      }
    }

    // Chip Filters
    for (var filter in tempSelChipFilters) {
      filteredList = getSubFilteredList(
        filteredList,
        filter,
        'label',
        tempSelChipFilters,
      );
    }

    // Datetime filters
    for (var filter in tempSelDatetimeFilters) {
      filteredList = getDatetimeFilteredList(
        filteredList,
        filter,
        tempSelDatetimeFilters,
      );
    }

    setList(filteredList);
  };

  // Filter list by datetime filter
  const getDatetimeFilteredList = (
    filteredList,
    filter,
    tempSelDatetimeFilters,
  ) => {
    const datetimeFilterTypes = ['min', 'max'];
    if (filterOptionDetails[filter]['isFilter']) {
      for (var i = 0; i < datetimeFilterTypes.length; i++) {
        const datetimeFilterType = datetimeFilterTypes[i];
        if (
          datetimeFilterType in tempSelDatetimeFilters[filter] &&
          tempSelDatetimeFilters[filter][datetimeFilterType] != null
        ) {
          const datetimeType = filterOptionDetails[filter]['type'];
          let selectedDatetime = null;
          if (datetimeType == 'date' && datetimeFilterType == 'min') {
            selectedDatetime = new Date(
              tempSelDatetimeFilters[filter][datetimeFilterType].setHours(
                0,
                0,
                0,
              ),
            );
          } else if (datetimeType == 'date' && datetimeFilterType == 'max') {
            selectedDatetime = new Date(
              tempSelDatetimeFilters[filter][datetimeFilterType].setHours(
                23,
                59,
                59,
              ),
            );
          } else if (datetimeType == 'time') {
            selectedDatetime = setSecondsToZero(
              new Date(tempSelDatetimeFilters[filter][datetimeFilterType]),
            );
          }
          filteredList = filterByDatetime(
            filteredList,
            filter,
            datetimeFilterType,
            selectedDatetime,
          );
        }
      }
    } else if (
      filterOptionDetails[filter]['nestedFilter'] != undefined &&
      filterOptionDetails[filter]['nestedFilter'].length > 0
    ) {
      const key = filterOptionDetails[filter]['nestedFilter'];
      const fieldKey = FIELD_MAPPING[filter];
      const tempFilteredList = [];

      filteredList.forEach((item) => {
        const keyItems = [];
        item[key].forEach((itemObj) => {
          let filterPass = true;
          const datetimeType = filterOptionDetails[filter]['type'];
          if (
            'min' in tempSelDatetimeFilters[filter] &&
            tempSelDatetimeFilters[filter]['min'] != null
          ) {
            let selectedDatetime = null;
            if (datetimeType == 'date') {
              selectedDatetime = new Date(
                tempSelDatetimeFilters[filter]['min'].setHours(0, 0, 0),
              );
            } else if (datetimeType == 'time') {
              selectedDatetime = setSecondsToZero(
                new Date(tempSelDatetimeFilters[filter]['min']),
              );
            }
            if (new Date(itemObj[fieldKey]) < selectedDatetime) {
              filterPass = false;
            }
          }
          if (
            'max' in tempSelDatetimeFilters[filter] &&
            tempSelDatetimeFilters[filter]['max'] != null
          ) {
            let selectedDatetime = null;
            if (datetimeType == 'date') {
              selectedDatetime = new Date(
                tempSelDatetimeFilters[filter]['max'].setHours(0, 0, 0),
              );
            } else if (datetimeType == 'time') {
              selectedDatetime = setSecondsToZero(
                new Date(tempSelDatetimeFilters[filter]['max']),
              );
            }
            if (new Date(itemObj[fieldKey]) > selectedDatetime) {
              filterPass = false;
            }
          }
          if (filterPass) {
            keyItems.push({ ...itemObj });
          }
        });

        tempFilteredList.push({
          ...item,
          activities: keyItems,
        });
      });

      filteredList = tempFilteredList;
    }
    return filteredList;
  };

  // Filter list by specific min/max date filter option
  const filterByDatetime = (
    filteredList,
    filter,
    datetimeFilterType,
    selectedDatetime,
  ) => {
    const fieldKey = FIELD_MAPPING[filter];

    if (datetimeFilterType == 'min') {
      filteredList =
        filteredList.filter(
          (obj) => new Date(obj[fieldKey]) >= selectedDatetime,
        ) || [];
    } else if (datetimeFilterType == 'max') {
      filteredList =
        filteredList.filter(
          (obj) => new Date(obj[fieldKey]) <= selectedDatetime,
        ) || [];
    }

    return filteredList;
  };

  // Apply filters
  // Only filter if required (isFilter is true)
  // For example, patient status is not meant for filtering - it requires new API call, so do not filter
  // Use custom options if declared in FILTER_MAPPING
  const getSubFilteredList = (filteredList, filter, id, tempSelFilters) => {
    if (filterOptionDetails[filter]['isFilter']) {
      const fieldKey = FIELD_MAPPING[filter];
      if (isEmptyObject(filterOptionDetails[filter]['options'])) {
        filteredList =
          filteredList.filter(
            (obj) => obj[fieldKey] === tempSelFilters[filter][id],
          ) || [];
      } else {
        // If the selected option maps to undefined (e.g., 'All'), treat as no filter
        const mappedValue =
          filterOptionDetails[filter]['options'][tempSelFilters[filter][id]];
        if (mappedValue === undefined) {
          // do not filter
        } else if (mappedValue === '__NO_CAREGIVER__') {
          // Special case: filter for patients with no caregiver
          filteredList =
            filteredList.filter(
              (obj) => !obj[fieldKey] || obj[fieldKey] === null,
            ) || [];
        } else {
          filteredList =
            filteredList.filter((obj) => obj[fieldKey] === mappedValue) || [];
        }
      }
    } else if (
      filterOptionDetails[filter]['nestedFilter'] != undefined &&
      filterOptionDetails[filter]['nestedFilter'].length > 0
    ) {
      filteredList = getNestedSubFilteredList(
        filteredList,
        filter,
        id,
        tempSelFilters,
      );
    }
    return filteredList;
  };

  // If list to be filtered is nested in a larger array of objects
  // E.g.: [{a: [{b: [{c: 1, d: 2, e: 3}]}]}] => want to filter array corresponding to b by property c
  // i.e. filter [{c: 1, d: 2, e: 3}]
  const getNestedSubFilteredList = (
    filteredList,
    filter,
    id,
    tempSelFilters,
  ) => {
    const key = filterOptionDetails[filter]['nestedFilter'];
    const tempFilteredList = [];
    filteredList.forEach((item) => {
      const keyItems = [];
      item[key].forEach((itemObj) => {
        const fieldKey = FIELD_MAPPING[filter];
        if (isEmptyObject(filterOptionDetails[filter]['options'])) {
          if (itemObj[fieldKey] == tempSelFilters[filter][id]) {
            keyItems.push({ ...itemObj });
          }
        } else {
          if (
            itemObj[fieldKey] ==
            filterOptionDetails[filter]['options'][tempSelFilters[filter][id]]
          ) {
            keyItems.push({ ...itemObj });
          }
        }
      });

      tempFilteredList.push({
        ...item,
        activities: keyItems,
      });
    });

    return tempFilteredList;
  };

  // Switch between search modes (full name, preferred name)
  const handleOnToggleSearchOptions = async (item) => {
    const label = SEARCH_OPTIONS[item - 1];
    setSearchOption(label);
    if (searchQuery != '') {
      handleSearchSortFilter({ tempSearchMode: label });
    }
  };

  // Switch between tabs
  // If user clicks on same tab, reset all search/sort/filter options
  const handleOnToggleViewMode = (mode) => {
    if (mode != viewMode) {
      setIsLoading(true);
    }
  };

  // Update search state and handle searching when user changes search query
  const handleSearch = (text) => {
    setSearchQuery(text);
    handleSearchSortFilter({ text: text });
  };

  const filterComponent = () => {
    return (
      <FilterModalCard
        testID={`${testID}_filter`}
        modalVisible={modalVisible}
        setModalVisible={setModalVisible}
        SORT_OPTIONS={viewMode ? SORT_OPTIONS[viewMode] : SORT_OPTIONS}
        FILTER_OPTIONS={viewMode ? FILTER_OPTIONS[viewMode] : FILTER_OPTIONS}
        FIELD_MAPPING={FIELD_MAPPING}
        filterOptionDetails={filterOptionDetails}
        originalList={originalList}
        initializeData={initializeData}
        onInitialize={onInitialize}
        applySortFilter={applySortFilter}
        setApplySortFilter={setApplySortFilter}
        sort={sort}
        setSort={setSort}
        dropdown={dropdown}
        setDropdown={setDropdown}
        chip={chip}
        setChip={setChip}
        autocomplete={autocomplete}
        setAutocomplete={setAutocomplete}
        datetime={datetime}
        setDatetime={setDatetime}
        handleSortFilter={handleSearchSortFilter}
        triggerVariant={variant === 'toolbar' ? 'button' : 'icon'}
        favouritesOnly={favouritesOnly}
        onFavouritesOnlyChange={onFavouritesOnlyChange}
      />
    );
  };

  const countComponent = () => {
    return itemCount != null ? (
      <View style={styles.itemCount} testID={`${testID}_count`}>
        <Text>
          No. of {itemType}: {itemCount}
        </Text>
      </View>
    ) : null;
  };

  const displayModeComponent = () => {
    return displayMode != '' ? (
      <View style={{ justifyContent: 'center' }}>
        <DisplayModeComponent
          testID={`${testID}_displayMode`}
          DISPLAY_MODES={DISPLAY_MODES}
          displayMode={displayMode}
          setDisplayMode={setDisplayMode}
        />
      </View>
    ) : null;
  };

  const filterIndicatorComponent = () => {
    if (!hideIndicator) {
      return (
        <View
          style={{
            justifyContent: 'center',
            flex: 1,
            marginTop: 2,
            flexDirection: 'row',
          }}
        >
          <FilterIndicator
            testID={`${testID}_indicator`}
            modalVisible={modalVisible}
            setModalVisible={setModalVisible}
            filterOptionDetails={filterOptionDetails}
            sort={sort}
            setSort={setSort}
            dropdown={dropdown}
            chip={chip}
            setChip={setChip}
            autocomplete={autocomplete}
            datetime={datetime}
            handleSortFilter={handleSearchSortFilter}
          />
        </View>
      );
    }
  };

  const searchBarComponent = () => {
    return (
      <SearchBar
        testID={`${testID}_search`}
        onChangeText={handleSearch}
        value={searchQuery}
        autoCapitalize="characters"
        inputContainerStyle={{
          borderTopRightRadius: 0,
          borderBottomRightRadius: 0,
          height: 47,
        }}
        handleOnToggleSearchOptions={handleOnToggleSearchOptions}
        SEARCH_OPTIONS={parseSelectOptions([...SEARCH_OPTIONS])}
        searchOption={SEARCH_OPTIONS.indexOf(searchOption) + 1}
        placeholder={
          SEARCH_OPTIONS.length > 1 ? 'Search' : `Search by ${searchOption}`
        }
      />
    );
  };

  const tabBarComponent = () => {
    return !isEmptyObject(VIEW_MODES) ? (
      <>
        <TabBar
          testID={`${testID}_tabBar`}
          TABS={VIEW_MODES}
          curTab={viewMode}
          setCurTab={setViewMode}
          handleSwitchTab={handleOnToggleViewMode}
        />
        <Divider />
      </>
    ) : null;
  };

  const verticalDividerComponent = () => {
    return (
      <Divider
        orientation="vertical"
        marginHorizontal="2%"
        height={'60%'}
        alignSelf={'center'}
      />
    );
  };

  // ---- Redesign toolbar (variant="toolbar") ----
  const SORT_SHORT_LABELS = {
    'Full Name': 'Name',
    'Preferred Name': 'Preferred name',
    'Patient Start Date': 'Start date',
    Caregiver: 'Caregiver',
  };

  // Same behaviour as tapping the sort chip in FilterIndicator.
  const toggleSortOrder = () => {
    if (isEmptyObject(sort['sel'])) {
      return;
    }
    const tempSelSort = { ...sort['sel'], asc: !sort['sel']['asc'] };
    setSort((prevState) => ({
      ...prevState,
      sel: { ...tempSelSort },
      tempSel: { ...tempSelSort },
    }));
    handleSearchSortFilter({ tempSelSort: { ...tempSelSort } });
  };

  // Cycle through the search fields (Full Name / Preferred Name).
  const cycleSearchOption = () => {
    if (SEARCH_OPTIONS.length < 2) {
      return;
    }
    const next =
      (SEARCH_OPTIONS.indexOf(searchOption) + 1) % SEARCH_OPTIONS.length;
    handleOnToggleSearchOptions(next + 1);
  };

  const hasActiveFilters = () => {
    const dropdownActive = Object.keys(dropdown['sel'] || {}).some(
      (f) => dropdown['sel'][f] && dropdown['sel'][f]['label'] != 'All',
    );
    const autoActive = Object.keys(autocomplete['sel'] || {}).some(
      (f) => autocomplete['sel'][f] && autocomplete['sel'][f]['title'] != 'All',
    );
    const datetimeActive = Object.keys(datetime['sel'] || {}).some((f) =>
      ['min', 'max'].some((k) => {
        const v = datetime['sel'][f] && datetime['sel'][f][k];
        const def = filterOptionDetails?.[f]?.options?.[k]?.default;
        return v != null && v != def;
      }),
    );
    return dropdownActive || autoActive || datetimeActive;
  };

  const toolbarComponent = () => {
    const sortSel = !isEmptyObject(sort['sel']) ? sort['sel'] : null;
    const sortLabel = sortSel ? sortSel['option']['label'] : null;
    return (
      <View style={styles.toolbarRow}>
        <View style={styles.toolbarSearch} testID={`${testID}_search`}>
          <MaterialIcons name="search" size={24} color={palette.muted} />
          <TextInput
            testID={`${testID}_search_input`}
            style={styles.toolbarSearchInput}
            value={searchQuery}
            onChangeText={handleSearch}
            placeholder="Search patients"
            placeholderTextColor={palette.muted}
            autoCapitalize="characters"
          />
          {SEARCH_OPTIONS.length > 1 ? (
            <TouchableOpacity
              testID={`${testID}_search_searchOptions`}
              style={styles.fieldChip}
              onPress={cycleSearchOption}
              accessibilityRole="button"
              accessibilityLabel={`Search by ${searchOption}`}
              accessibilityHint="Switches the field searched"
            >
              <Text style={styles.fieldChipText}>{searchOption}</Text>
              <MaterialIcons
                name="arrow-drop-down"
                size={22}
                color={palette.primaryText}
              />
            </TouchableOpacity>
          ) : null}
        </View>
        {sortLabel ? (
          <TouchableOpacity
            testID={`${testID}_sortToggle`}
            style={styles.toolbarButton}
            onPress={toggleSortOrder}
            accessibilityRole="button"
            accessibilityLabel={`Sorted by ${sortLabel}, ${
              sortSel['asc'] ? 'ascending' : 'descending'
            }`}
          >
            <Text style={styles.toolbarButtonText}>
              {SORT_SHORT_LABELS[sortLabel] || sortLabel}
            </Text>
            <MaterialIcons
              name={sortSel['asc'] ? 'arrow-upward' : 'arrow-downward'}
              size={20}
              color={palette.text2}
            />
          </TouchableOpacity>
        ) : null}
        {filterComponent()}
        {toolbarRight}
      </View>
    );
  };

  return (
    <Center testID={testID} backgroundColor={colors.white} zindex={1}>
      {tabBarComponent()}
      {variant === 'toolbar' ? (
        <>
          {toolbarComponent()}
          {!hideIndicator && hasActiveFilters() ? (
            <View style={styles.toolbarIndicatorRow}>
              <FilterIndicator
                testID={`${testID}_indicator`}
                modalVisible={modalVisible}
                setModalVisible={setModalVisible}
                filterOptionDetails={filterOptionDetails}
                sort={sort}
                setSort={setSort}
                dropdown={dropdown}
                chip={chip}
                setChip={setChip}
                autocomplete={autocomplete}
                datetime={datetime}
                handleSortFilter={handleSearchSortFilter}
                hideSort
              />
            </View>
          ) : null}
        </>
      ) : hideSearchBar ? (
        <View
          flexDirection="row"
          style={{
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          {countComponent()}
          {filterIndicatorComponent()}
          {verticalDividerComponent()}
          {filterComponent()}
        </View>
      ) : (
        <>
          <View style={styles.optionsContainer}>
            {searchBarComponent()}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              {filterComponent()}
              {displayModeComponent()}
            </View>
          </View>
          <View
            style={[styles.optionsContainer, { paddingTop: 0, width: '100%' }]}
          >
            <View style={styles.bottomRowLeft}>
              {countComponent()}
              {verticalDividerComponent()}
              {filterIndicatorComponent()}
            </View>
            {countRightComponent ? (
              <View style={styles.bottomRowRight}>{countRightComponent}</View>
            ) : null}
          </View>
        </>
      )}
      {variant === 'toolbar' ? null : <Divider />}
    </Center>
  );
}

const styles = StyleSheet.create({
  optionsContainer: {
    flexDirection: 'row',
    paddingVertical: '1%',
    paddingHorizontal: '2%',
    alignSelf: 'flex-start',
    flexWrap: 'wrap',
  },
  dropDownOptionsAlignment: {
    marginTop: 10,
    marginHorizontal: 10,
  },
  searchBar: {
    flex: 1,
    marginTop: 5,
  },
  itemCount: {
    marginLeft: '2%',
    paddingVertical: '1.5%',
    alignSelf: 'flex-start',
    ...typography.body1,
  },
  bottomRowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  bottomRowRight: {
    alignSelf: 'center',
    marginRight: '2%',
  },
  // Redesign toolbar
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
  },
  toolbarSearch: {
    flex: 1,
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.fieldFill,
    borderRadius: radius.input,
    borderWidth: 1.5,
    borderColor: palette.borderControl,
    paddingLeft: 14,
    paddingRight: 6,
    marginRight: 10,
  },
  toolbarSearchInput: {
    flex: 1,
    ...typeTokens.body,
    fontSize: 17,
    color: palette.text,
    marginLeft: 8,
    paddingVertical: 8,
  },
  fieldChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: palette.borderField,
    paddingLeft: 10,
    paddingRight: 4,
    minHeight: 40,
  },
  fieldChipText: {
    ...typeTokens.smallSemibold,
    fontSize: 15,
    color: palette.primaryText,
  },
  toolbarButton: {
    height: 54,
    minWidth: layout.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: palette.borderControl,
    backgroundColor: palette.surface,
    marginRight: 10,
  },
  toolbarButtonText: {
    ...typeTokens.smallSemibold,
    fontSize: 16,
    color: palette.text2,
    marginRight: 4,
  },
  toolbarIndicatorRow: {
    width: '100%',
    paddingHorizontal: 24,
    paddingTop: 6,
    flexDirection: 'row',
  },
});

export default SearchFilterBar;
