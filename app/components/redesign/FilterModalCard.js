// Libs
import React, { useEffect, useRef, useState } from 'react';
import { AutocompleteDropdown } from 'react-native-autocomplete-dropdown';
import { Icon } from 'native-base';
import {
  Keyboard,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

// Configurations
import colors from 'app/config/redesign/colors';
import { palette, radius, fonts, categoryColors } from 'app/config/theme';

// Components
import DateInputField from 'app/components/redesign/DateInputField';
import Dialog from 'app/components/ui/Dialog';
import Dropdown from 'app/components/ui/Dropdown';
import PrimaryButton from 'app/components/ui/PrimaryButton';
import { activityCategory } from 'app/utility/activityCategory';

// Utilities
import {
  isEmptyObject,
  parseAutoCompleteOptions,
  parseSelectOptions,
  sortFilterInitialState,
  updateState,
} from 'app/utility/miscFunctions';

const FilterModalCard = ({
  testID = '',
  modalVisible,
  setModalVisible,

  SORT_OPTIONS = [],
  FILTER_OPTIONS = [],
  FIELD_MAPPING = {},
  filterOptionDetails = {},
  originalList = [],
  initializeData,
  onInitialize,
  applySortFilter,
  setApplySortFilter,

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

  time = sortFilterInitialState,
  setTime = () => {},

  filterIconSize = 12,
  handleSortFilter,
  // 'button' = bordered 46x46 square used in the redesign toolbar
  triggerVariant = 'icon',
  // Optional "Favourites only" switch (applied with Apply, cleared by Reset)
  favouritesOnly,
  onFavouritesOnlyChange,
}) => {
  // Types of filter display options
  const FILTER_TYPES = ['chip', 'dropdown', 'autocomplete', 'date', 'time'];

  const initialRef = useRef(null);
  const finalRef = useRef(null);
  const searchRefs = useRef({});

  const [isModalVisible, setIsModalVisible] = useState(modalVisible || true);
  const [isLoading, setIsLoading] = useState(true);
  const hasFavourites = typeof onFavouritesOnlyChange === 'function';
  const [tempFavourites, setTempFavourites] = useState(!!favouritesOnly);
  const isOpen = modalVisible != undefined ? modalVisible : isModalVisible;

  // Start from the applied favourites value each time the dialog opens
  useEffect(() => {
    if (isOpen) setTempFavourites(!!favouritesOnly);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Whenever data changes, reinitialize sort and filter options and apply search, sort, filter
  useEffect(() => {
    if (initializeData) {
      initSortFilterOptions();
      onInitialize();
    }
  }, [initializeData]);

  // Re-initialize sort and filter values to currently applied values whenever modal opens
  useEffect(() => {
    setIsLoading(true);

    const update = (prevState) => ({
      ...prevState,
      tempSel: { ...prevState.sel },
    });

    setSort((prevState) => update(prevState));
    setDropdown((prevState) => update(prevState));
    setChip((prevState) => update(prevState));
    setAutocomplete((prevState) => update(prevState));
    setDatetime((prevState) => update(prevState));
    setTime((prevState) => update(prevState));

    Keyboard.dismiss();
    setIsLoading(false);
  }, [isModalVisible]);

  // Initialize sort and filteroptions based on view mode
  const initSortFilterOptions = () => {
    let tempSort = initSort();
    setSort(tempSort);

    let tempFilters = initFilterOptions();
    let tempChip = tempFilters.tempChip;
    let tempDropdown = tempFilters.tempDropdown;
    let tempAutocomplete = tempFilters.tempAutocomplete;
    let tempDatetime = tempFilters.tempDatetime;
    setDropdown(tempDropdown);
    setChip(tempChip);
    setAutocomplete(tempAutocomplete);
    setDatetime(tempDatetime);

    // Do not sort/filter if applySortFilter is false
    // For example, if only temporarily updating filter options when modal is open, no need to apply sort/filter
    if (applySortFilter) {
      handleSortFilter({
        tempSelSort: tempSort['tempSel'],
        tempSelDropdownFilters: tempDropdown['tempSel'],
        tempSelChipFilters: tempChip['tempSel'],
        tempSelAutocompleteFilters: tempAutocomplete['tempSel'],
        tempSelDatetimeFilters: tempDatetime['tempSel'],
      });
    } else {
      setApplySortFilter(true);
    }
  };

  // Initialize sort state
  const initSort = () => {
    let tempSort = {
      filterOptions: parseSelectOptions(SORT_OPTIONS),
      sel: {},
      tempSel: {},
    };

    if (SORT_OPTIONS.length > 0) {
      const keys = ['sel', 'tempSel'];
      for (var i = 0; i < keys.length; i++) {
        const key = keys[i];
        if ('option' in sort[key]) {
          let label = sort[key]['option']['label'];

          if (sort['filterOptions'].find((x) => x['label'] == label)) {
            tempSort[key] = {
              option: sort['filterOptions'].find((x) => x['label'] == label),
              asc: sort[key]['asc'],
            };
          } else {
            tempSort[key] = {
              option: sort['filterOptions'][0],
              asc: label.toLowerCase().includes('date') ? false : true,
            };
          }
        } else {
          tempSort[key] = {
            option: tempSort['filterOptions'][0],
            asc: tempSort['filterOptions'][0]['label']
              .toLowerCase()
              .includes('date')
              ? false
              : true,
          };
        }
      }
    }
    return tempSort;
  };

  // Initialize filter states
  const initFilterOptions = () => {
    let tempDropdown = { filterOptions: {}, sel: {}, tempSel: {} };
    let tempChip = { filterOptions: {}, sel: {}, tempSel: {} };
    let tempAutocomplete = { filterOptions: {}, sel: {}, tempSel: {} };
    let tempDatetime = { filterOptions: {}, sel: {}, tempSel: {} };

    if (FILTER_OPTIONS.length > 0) {
      for (var filter of FILTER_OPTIONS) {
        let tempFilterOptionList;

        // If no custom options for a filter, get options from patient list by taking distinct values of the filter property
        if (isEmptyObject(filterOptionDetails[filter]['options'])) {
          tempFilterOptionList = originalList.map(
            (x) => x[FIELD_MAPPING[filter]],
          );
          tempFilterOptionList = Array.from(new Set(tempFilterOptionList));
        }

        // Parse filter options based on dropdown/chip type
        switch (filterOptionDetails[filter]['type']) {
          case 'chip':
            if (!isEmptyObject(filterOptionDetails[filter]['options'])) {
              tempFilterOptionList = Object.keys(
                filterOptionDetails[filter]['options'],
              );
            }
            tempChip['filterOptions'][filter] =
              parseSelectOptions(tempFilterOptionList);
            tempChip = initSelectedFilters(tempChip, filter, chip);
            break;
          case 'dropdown':
            if (!isEmptyObject(filterOptionDetails[filter]['options'])) {
              tempDropdown.filterOptions[filter] = [
                { label: 'All', value: 'All' },
                ...Object.entries(filterOptionDetails[filter]['options']).map(
                  ([key, label]) => ({
                    value: label,
                    label: key,
                  }),
                ),
              ];
            } else {
              tempDropdown['filterOptions'][filter] = parseSelectOptions([
                'All',
                ...tempFilterOptionList,
              ]);
            }
            tempDropdown = initSelectedFilters(tempDropdown, filter, dropdown);
            break;
          case 'autocomplete':
            if (!isEmptyObject(filterOptionDetails[filter]['options'])) {
              tempAutocomplete.filterOptions[filter] = [
                { title: 'All', id: 'All' },
                ...Object.entries(filterOptionDetails[filter]['options']).map(
                  ([key, value]) => ({
                    id: value,
                    title: key,
                  }),
                ),
              ];
            } else {
              tempAutocomplete['filterOptions'][filter] =
                parseAutoCompleteOptions(['All', ...tempFilterOptionList]);
            }
            tempAutocomplete = initSelectedFilters(
              tempAutocomplete,
              filter,
              autocomplete,
              'id',
            );
            break;
          case 'time':
          case 'date':
            tempDatetime['filterOptions'][filter] = {};
            tempDatetime['sel'][filter] = {};
            tempDatetime['tempSel'][filter] = {};
            const keys = ['min', 'max'];
            for (var i = 0; i < keys.length; i++) {
              const key = keys[i];
              if (key in filterOptionDetails[filter]['options']) {
                tempDatetime['filterOptions'][filter][key] = {
                  default:
                    filterOptionDetails[filter]['options'][key]['default'] ||
                    null,
                  limit:
                    filterOptionDetails[filter]['options'][key]['limit'] ||
                    null,
                };
                tempDatetime['sel'][filter][key] =
                  filter in datetime['sel']
                    ? datetime['sel'][filter][key]
                    : tempDatetime['filterOptions'][filter][key]['default'];
                tempDatetime['tempSel'][filter][key] =
                  filter in datetime['tempSel']
                    ? datetime['tempSel'][filter][key]
                    : tempDatetime['filterOptions'][filter][key]['default'];
              }
            }
            break;
        }
      }
    }
    return { tempChip, tempDropdown, tempAutocomplete, tempDatetime };
  };

  // If filter already selected, set to new filter with same value if exists
  // Otherwise set to first option
  // Note: real time update of tempsel value will not be reflected in autocomplete
  const initSelectedFilters = (temp, filter, og, key = 'value') => {
    if (filter in og['tempSel']) {
      let sel = og['sel'][filter][key];
      temp['sel'][filter] =
        temp['filterOptions'][filter].find((x) => x[key] == sel) ||
        temp['filterOptions'][filter][0];
      let tempSel = og['tempSel'][filter][key];
      temp['tempSel'][filter] =
        temp['filterOptions'][filter].find((x) => x[key] == tempSel) ||
        temp['filterOptions'][filter][0];
    } else {
      temp['sel'][filter] = temp['filterOptions'][filter][0];
      temp['tempSel'][filter] = temp['filterOptions'][filter][0];
    }
    return temp;
  };

  // Apply sort and filter values and close modal
  const handleApply = () => {
    updateState(setIsModalVisible, setModalVisible, false);
    if (hasFavourites) onFavouritesOnlyChange(tempFavourites);
    const update = (prevState) => ({
      ...prevState,
      sel: { ...prevState.tempSel },
    });

    setSort((prevState) => update(prevState));
    setDropdown((prevState) => update(prevState));
    setChip((prevState) => update(prevState));
    setAutocomplete((prevState) => update(prevState));
    setDatetime((prevState) => update(prevState));

    handleSortFilter({
      tempSelSort: sort['tempSel'],
      tempSelDropdownFilters: dropdown['tempSel'],
      tempSelChipFilters: chip['tempSel'],
      tempSelAutocompleteFilters: autocomplete['tempSel'],
      tempSelDatetimeFilters: datetime['tempSel'],
    });
  };

  // Set selected and temporary selected options for each filter to the default (first option)
  const resetFilters = (temp, filters) => {
    for (var filter in filters ? { [filters]: null } : temp['filterOptions']) {
      temp['sel'][filter] = temp['filterOptions'][filter][0];
      temp['tempSel'][filter] = temp['filterOptions'][filter][0];
    }
    return temp;
  };

  const resetDatetimeFilters = (temp) => {
    for (var filter in temp['filterOptions']) {
      if ('min' in temp['filterOptions'][filter]) {
        temp['sel'][filter]['min'] =
          temp['filterOptions'][filter]['min']['default'];
        temp['tempSel'][filter]['min'] =
          temp['filterOptions'][filter]['min']['default'];
      }
      if ('max' in temp['filterOptions'][filter]) {
        temp['sel'][filter]['max'] =
          temp['filterOptions'][filter]['max']['default'];
        temp['tempSel'][filter]['max'] =
          temp['filterOptions'][filter]['max']['default'];
      }
    }
    return temp;
  };

  // Reset sort and filter values and close modal
  const handleReset = () => {
    // console.log('MODAL -', 5, 'handleReset')

    let tempDropdown = resetFilters({ ...dropdown });
    let tempChip = resetFilters({ ...chip });
    let tempAutocomplete = resetFilters({ ...autocomplete });
    let tempSortSel = {
      option: { ...sort.filterOptions[0] },
      asc: true,
    };
    let tempDatetime = resetDatetimeFilters({ ...datetime });

    setSort((prevState) => ({
      ...prevState,
      sel: { ...tempSortSel },
      tempSel: { ...tempSortSel },
    }));
    setDropdown(tempDropdown);
    setChip(tempChip);
    setAutocomplete(tempAutocomplete);
    setDatetime(tempDatetime);

    updateState(setIsModalVisible, setModalVisible, false);
    if (hasFavourites) onFavouritesOnlyChange(false);
    handleSortFilter({
      tempSelSort: tempSortSel,
      tempSelDropdownFilters: tempDropdown['tempSel'],
      tempSelChipFilters: tempChip['tempSel'],
      tempSelAutoCompleteFilters: tempAutocomplete['tempSel'],
      tempSelDatetimeFilters: tempDatetime['tempSel'],
    });
  };

  // Set display value of sort item is selected
  const handleOnSelectChipSort = (item) => {
    // console.log('MODAL -', 6, 'handleOnSelectChipSort')

    let asc = true;
    if (sort['tempSel']['option']['value'] == item.value) {
      asc = !sort['tempSel']['asc'];
    }
    setSort((prevState) => ({
      ...prevState,
      tempSel: {
        option: item,
        asc: asc,
      },
    }));
  };

  // Set display value of dropdown filter when item is selected
  const handleOnSelectDropdownFilter = (index, filter) => {
    // console.log('MODAL -', 7, 'handleOnSelectDropdownFilter')

    let tempSelectedFilters = { ...dropdown['tempSel'] };
    tempSelectedFilters[filter] = dropdown['filterOptions'][filter].filter(
      (x) => x.value == index,
    )[0];
    setDropdown((prevState) => ({
      ...prevState,
      tempSel: tempSelectedFilters,
    }));
  };

  // Set display value of dropdown filter when item is selected
  const handleOnSelectAutocompleteFilter = (item, filter) => {
    // console.log('MODAL -', 8, 'handleOnSelectAutocompleteFilter')

    if (item) {
      let tempSelectedFilters = autocomplete['tempSel'];
      tempSelectedFilters[filter] = item;
      item &&
        setAutocomplete((prevState) => ({
          ...prevState,
          tempSel: tempSelectedFilters,
        }));
    }
  };

  // Set display value of chip filter when item is selected
  const handleOnSelectChipFilter = (item, filter) => {
    // console.log('MODAL -', 9, 'handleOnSelectChipFilter')

    let tempSelectedFilters = { ...chip['tempSel'] };
    tempSelectedFilters[filter] = item;
    setChip((prevState) => ({
      ...prevState,
      tempSel: { ...tempSelectedFilters },
    }));
  };

  // Set display value of date filter when item is selected
  const handleOnSelectDatetimeFilter = (datetimeVal, filter, type) => {
    let tempSelectedDatetimeFilter = { ...datetime['tempSel'][filter] } || {};

    if (type == 'min') {
      tempSelectedDatetimeFilter['min'] = datetimeVal;
    } else if (type == 'max') {
      tempSelectedDatetimeFilter['max'] = datetimeVal;
    }

    setDatetime((prevState) => ({
      ...prevState,
      tempSel: {
        ...prevState['tempSel'],
        [filter]: tempSelectedDatetimeFilter,
      },
    }));
  };

  // Set upper limit of date filter
  const setMaxDate = (filter, type) => {
    let maxDate = datetime['filterOptions'][filter][type]['limit']
      ? datetime['filterOptions'][filter][type]['limit']['max']
      : null;
    if (type == 'min') {
      if ('max' in datetime['tempSel'][filter]) {
        maxDate =
          datetime['tempSel'][filter]['max'] == null
            ? maxDate
            : maxDate == null
            ? datetime['tempSel'][filter]['max']
            : datetime['tempSel'][filter]['max'] < maxDate
            ? datetime['tempSel'][filter]['max']
            : maxDate;
      }
    }
    return maxDate;
  };
  // Set lower limit of date filter
  const setMinDate = (filter, type) => {
    let minDate = datetime['filterOptions'][filter][type]['limit']
      ? datetime['filterOptions'][filter][type]['limit']['min']
      : null;
    if (type == 'max') {
      if ('min' in datetime['tempSel'][filter]) {
        minDate =
          datetime['tempSel'][filter]['min'] == null
            ? minDate
            : minDate == null
            ? datetime['tempSel'][filter]['min']
            : datetime['tempSel'][filter]['min'] > minDate
            ? datetime['tempSel'][filter]['min']
            : minDate;
      }
    }
    return minDate;
  };

  // For time filters where user has input both min and max time, ensure that min time is less than max time
  // Else show error and disable submit button
  const checkTimeFilterError = (filter) => {
    let err = false;
    if (
      'min' in datetime['filterOptions'][filter] &&
      'max' in datetime['filterOptions'][filter]
    ) {
      if (
        datetime['tempSel'][filter]['min'] != null &&
        datetime['tempSel'][filter]['max'] != null
      ) {
        if (
          datetime['tempSel'][filter]['min'] >
          datetime['tempSel'][filter]['max']
        ) {
          err = true;
        }
      }
    }
    return err;
  };

  const checkFilterError = () => {
    let err = false;
    for (var filter in datetime['filterOptions']) {
      if (filterOptionDetails[filter]['type'] == 'time') {
        err = checkTimeFilterError(filter) || false;
      }
    }
    return err;
  };

  // Display labels in sentence case ("Patient Start Date" -> "Patient start date")
  const sentence = (label = '') => {
    const str = String(label);
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  // Dropdown options for the shared Dropdown. With `grouping: 'activityCategory'`
  // in filterOptionDetails, options are grouped by activity category with
  // colour dots (design screen 04). `allLabel` renames the "All" option.
  const CATEGORY_ORDER = [
    'respiratory',
    'physio',
    'vitals',
    'leisure',
    'other',
  ];
  const dropdownOptions = (filter) => {
    const details = filterOptionDetails[filter] || {};
    const options = (dropdown['filterOptions'][filter] || []).map((o) => ({
      ...o,
      label: o.label === 'All' && details.allLabel ? details.allLabel : o.label,
    }));
    if (details.grouping !== 'activityCategory') return options;
    const [first, ...rest] = options;
    const grouped = rest
      .map((o) => {
        const key = activityCategory(o.label);
        const c = categoryColors[key] || categoryColors.other;
        return {
          ...o,
          group: key === 'other' ? 'Other' : c.label,
          dotColor: c.dot,
          order: CATEGORY_ORDER.indexOf(key),
        };
      })
      .sort((a, b) => a.order - b.order);
    return [first, ...grouped];
  };

  const renderChip = ({ key, label, selected, onPress, chipTestID, arrow }) => (
    <TouchableOpacity
      key={key}
      testID={chipTestID}
      onPress={onPress}
      style={[styles.chip, selected ? styles.chipSelected : null]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text
        style={[styles.chipText, selected ? styles.chipTextSelected : null]}
      >
        {label}
      </Text>
      {arrow ? (
        <MaterialIcons
          name={arrow}
          size={15}
          color={palette.white}
          style={styles.chipArrow}
        />
      ) : null}
    </TouchableOpacity>
  );

  const filterError = checkFilterError();

  return (
    <View testID={testID}>
      <TouchableOpacity
        testID={`${testID}_icon`}
        style={
          triggerVariant === 'button' ? styles.filterButton : styles.filterIcon
        }
        accessibilityRole="button"
        accessibilityLabel="Sort and filter"
        onPress={() => updateState(setIsModalVisible, setModalVisible, true)}
      >
        {triggerVariant === 'button' ? (
          <MaterialIcons name="filter-list" size={26} color={palette.text2} />
        ) : (
          <Icon
            as={<MaterialIcons name="filter-list" />}
            size={filterIconSize}
            color={colors.green}
          ></Icon>
        )}
      </TouchableOpacity>
      {!isLoading ? (
        <Dialog
          visible={isOpen}
          onClose={() => updateState(setIsModalVisible, setModalVisible, false)}
          title="Sort & filter"
          width="60%"
          maxWidth={620}
          testID={`${testID}_dialog`}
          footer={
            <>
              <PrimaryButton
                testID={`${testID}_reset`}
                title="Reset"
                variant="secondary"
                height={48}
                onPress={() => {
                  handleReset();
                }}
              />
              <View style={styles.footerGap} />
              <PrimaryButton
                testID={`${testID}_apply`}
                title="Apply"
                variant="strong"
                height={48}
                disabled={filterError}
                onPress={() => {
                  handleApply();
                }}
              />
            </>
          }
        >
          <ScrollView
            style={styles.body}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
          >
            {sort['filterOptions'].length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.label}>Sort by</Text>
                <View testID={`${testID}_sort`} style={styles.chipOptions}>
                  {sort['filterOptions'].map((item) => {
                    const selected =
                      sort['tempSel']['option'] &&
                      sort['tempSel']['option'].value == item.value;
                    return renderChip({
                      key: item.value,
                      label: sentence(item.label),
                      selected,
                      chipTestID: `${testID}_sort_${item.label}`,
                      onPress: () => handleOnSelectChipSort(item),
                      arrow: selected
                        ? sort['tempSel']['asc']
                          ? 'arrow-upward'
                          : 'arrow-downward'
                        : null,
                    });
                  })}
                </View>
              </View>
            ) : null}
            {!isEmptyObject(chip['filterOptions']) ? (
              <View testID={`${testID}_chip`}>
                {Object.keys(chip['sel']).map((filter) => (
                  <View
                    key={filter}
                    style={styles.section}
                    testID={`${testID}_chip_${filter}`}
                  >
                    <Text style={styles.label}>{sentence(filter)}</Text>
                    <View style={styles.chipOptions}>
                      {chip['filterOptions'][filter].map((item) => {
                        const selected = chip['tempSel'][filter]
                          ? chip['tempSel'][filter].value == item.value
                          : chip['filterOptions'][filter][0].value ==
                            item.value;
                        return renderChip({
                          key: item.value,
                          label: item.label,
                          selected,
                          chipTestID: `${testID}_chip_${filter}_${item.label}`,
                          onPress: () => handleOnSelectChipFilter(item, filter),
                        });
                      })}
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
            {!isEmptyObject(dropdown['filterOptions']) ? (
              <View testID={`${testID}_dropdown`}>
                {Object.keys(dropdown['filterOptions']).map((filter) => (
                  <Dropdown
                    key={filter}
                    testID={`${testID}_dropdown_${filter}`}
                    label={sentence(filter)}
                    options={dropdownOptions(filter)}
                    value={
                      dropdown['tempSel'][filter]
                        ? dropdown['tempSel'][filter].value
                        : undefined
                    }
                    onChange={(value) =>
                      handleOnSelectDropdownFilter(value, filter)
                    }
                    placeholder="Select"
                    maxMenuHeight={340}
                    style={styles.dropdown}
                  />
                ))}
              </View>
            ) : null}
            {!isEmptyObject(autocomplete['filterOptions']) ? (
              <View testID={`${testID}_auto`}>
                {Object.keys(autocomplete['filterOptions']).map((filter) => (
                  <View key={filter} style={styles.section}>
                    <Text style={styles.label}>{sentence(filter)}</Text>
                    <AutocompleteDropdown
                      testID={`${testID}_auto_${filter}`}
                      ref={searchRefs[filter]}
                      closeOnBlur={false}
                      dataSet={autocomplete['filterOptions'][filter]}
                      onSelectItem={(item) =>
                        handleOnSelectAutocompleteFilter(item, filter)
                      }
                      onClear={() => resetFilters(autocomplete, filter)}
                      textInputProps={{
                        placeholder: 'Enter value',
                        autoCorrect: false,
                        autoCapitalize: 'none',
                      }}
                      initialValue={autocomplete['sel'][filter]}
                      suggestionsListMaxHeight={150}
                      useFilter={true}
                    />
                  </View>
                ))}
              </View>
            ) : null}
            {!isEmptyObject(datetime['filterOptions']) ? (
              <View testID={`${testID}_datetime`}>
                {Object.keys(datetime['filterOptions']).map((filter) => {
                  const opts = datetime['filterOptions'][filter];
                  const hasMin = 'min' in opts;
                  const hasMax = 'max' in opts;
                  const mode = filterOptionDetails[filter]['type'];
                  const field = (key) => (
                    <View style={styles.rangeField}>
                      <DateInputField
                        testID={`${testID}_datetime_${key}_${filter}`}
                        hideDayOfWeek
                        allowNull
                        mode={mode}
                        placeholder={
                          mode == 'date' ? 'Select date' : 'Select time'
                        }
                        value={datetime['tempSel'][filter][key]}
                        maximumInputDate={setMaxDate(filter, key)}
                        minimumInputDate={setMinDate(filter, key)}
                        handleFormData={(date) =>
                          handleOnSelectDatetimeFilter(date, filter, key)
                        }
                        dateForTime={
                          filterOptionDetails[filter]['options']['date']
                        }
                      />
                    </View>
                  );
                  return (
                    <View
                      key={filter}
                      style={styles.section}
                      testID={`${testID}_datetime_${filter}`}
                    >
                      <Text style={styles.label}>
                        {sentence(filter)}
                        {!hasMin ? ' (maximum)' : ''}
                        {!hasMax ? ' (minimum)' : ''}
                      </Text>
                      <LocalizationProvider dateAdapter={AdapterDayjs}>
                        <View style={styles.range}>
                          {hasMin ? field('min') : null}
                          {hasMin && hasMax ? (
                            <Text style={styles.rangeTo}>to</Text>
                          ) : null}
                          {hasMax ? field('max') : null}
                        </View>
                      </LocalizationProvider>
                      {checkTimeFilterError(filter) ? (
                        <Text
                          testID={`${testID}_date_error_${filter}`}
                          style={styles.errorMsg}
                        >
                          Start time cannot be greater than end time
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ) : null}
            {hasFavourites ? (
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Favourites only</Text>
                <Switch
                  testID={`${testID}_favourites`}
                  value={tempFavourites}
                  onValueChange={setTempFavourites}
                  trackColor={{
                    false: palette.borderField,
                    true: palette.primaryStrong,
                  }}
                  thumbColor={palette.white}
                  accessibilityLabel="Favourites only"
                />
              </View>
            ) : null}
          </ScrollView>
        </Dialog>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  filterIcon: {
    marginLeft: 8,
  },
  filterButton: {
    width: 54,
    height: 54,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: palette.borderControl,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  body: { flexGrow: 0 },
  section: { marginBottom: 16 },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: palette.text2,
    marginBottom: 8,
  },
  chipOptions: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: radius.chip,
    borderWidth: 1,
    borderColor: palette.primaryStrong,
    backgroundColor: palette.surface,
    marginRight: 8,
    marginBottom: 8,
  },
  chipSelected: { backgroundColor: palette.primaryStrong },
  chipText: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: palette.primaryStrong,
  },
  chipTextSelected: { color: palette.white },
  chipArrow: { marginLeft: 4 },
  dropdown: { marginBottom: 16 },
  range: { flexDirection: 'row', alignItems: 'flex-start' },
  rangeField: { flex: 1 },
  rangeTo: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: palette.muted,
    marginHorizontal: 10,
    marginTop: 16,
  },
  errorMsg: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: palette.now,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    marginBottom: 4,
  },
  switchLabel: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: palette.text,
  },
  footerGap: { width: 12 },
});

export default FilterModalCard;
