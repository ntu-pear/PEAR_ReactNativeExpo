// Libs
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { VStack, useDisclose } from 'native-base';
import { MaterialIcons } from '@expo/vector-icons';

// Configurations
import {
  palette,
  type as typeTokens,
  radius,
  layout,
  shadow,
} from 'app/config/theme';

// Components
import ErrorMessage from 'app/components/ErrorMessage';
import RequiredIndicator from 'app/components/redesign/RequiredIndicator';

// Redesign: opens as a menu directly under the field (never a bottom sheet).
// Open field gets a 2px primaryStrong border and the chevron flips up; the
// selected option has a primaryTint background and a tick. The search box is
// kept for long lists (> 15 options) so no existing behaviour is lost.
function SelectionInputField({
  testID = '',
  isRequired = false,
  hideError = true,
  showTitle = true,
  title = '',
  placeholder = '',
  onDataChange = () => {},
  value = '',
  dataArray = [],
  onEndEditing = () => {},
  isDisabledItems = {},
  selectBoxStyle = {},
  displayTextStyle = {},
  arrowIconColor = palette.text2,
}) {
  const invalid = isRequired && (value === 0 || value == null || value === '');
  const error = { isError: invalid, errorMsg: '' };
  const [selectedValue, setSelectedValue] = useState(value ? value : null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredData, setFilteredData] = useState(dataArray);

  const { isOpen, onOpen, onClose, onToggle } = useDisclose(); // Controls dropdown visibility

  useEffect(() => {
    onEndEditing(invalid);
  }, [invalid, onEndEditing]);

  useEffect(() => {
    if (isDisabledItems.length > 0) {
      if (isDisabledItems[value] === true) {
        setSelectedValue(
          Object.keys(isDisabledItems).find(
            (key) => isDisabledItems[key] === true,
          ) || null,
        );
      }
    }
  }, [isDisabledItems, value]);

  // Keep internal selected value in sync with prop changes (e.g. edit-mode prefills)
  useEffect(() => {
    setSelectedValue(value ? value : null);
  }, [value]);

  // Filter data based on search input
  useEffect(() => {
    setFilteredData(
      dataArray.filter((item) =>
        (item.label ?? '').toLowerCase().includes(searchQuery.toLowerCase()),
      ),
    );
  }, [searchQuery, dataArray]);

  // Clear search query every time the selection input is opened
  const handleOpen = () => {
    setSearchQuery('');
    if (isOpen) {
      onClose();
    } else {
      onOpen();
    }
  };

  const handleValueChanged = (selected) => {
    setSelectedValue(selected);
    onDataChange(selected);
    onClose(); // Close dropdown after selection
  };

  const isSelected = (item) => String(selectedValue) === String(item.value);

  return (
    <View testID={testID} style={styles.componentContainer}>
      <VStack>
        {showTitle && (
          <Text style={styles.titleMsg}>
            {title}
            {isRequired ? <RequiredIndicator /> : ''}
          </Text>
        )}

        {/* Selection Box (Triggers the dropdown) */}
        <TouchableOpacity
          onPress={handleOpen}
          accessibilityRole="button"
          accessibilityState={{ expanded: isOpen }}
          style={[
            styles.selectBox,
            isOpen ? styles.selectBoxOpen : null,
            selectBoxStyle,
          ]}
        >
          <Text
            numberOfLines={1}
            style={[
              selectedValue ? styles.selectedText : styles.placeholderText,
              displayTextStyle,
            ]}
          >
            {selectedValue
              ? dataArray.find(
                  (item) => String(item.value) === String(selectedValue),
                )?.label
              : placeholder}
          </Text>
          <MaterialIcons
            name={isOpen ? 'expand-less' : 'expand-more'}
            size={22}
            color={arrowIconColor}
          />
        </TouchableOpacity>

        {/* Menu under the field */}
        {isOpen ? (
          <View testID={`${testID}_menu`} style={styles.menu}>
            {dataArray.length > 15 && (
              <TextInput
                testID={`${testID}_search`}
                style={styles.searchBar}
                placeholder="Search..."
                placeholderTextColor={palette.subtle}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            )}
            <ScrollView
              style={styles.menuScroll}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
            >
              {filteredData.map((item) => (
                <TouchableOpacity
                  key={String(item.value)}
                  style={[
                    styles.item,
                    isSelected(item) && styles.selectedItem,
                    isDisabledItems[item.value] && styles.disabledItem,
                  ]}
                  onPress={() => handleValueChanged(item.value)}
                  disabled={isDisabledItems[item.value]}
                >
                  <Text
                    style={[
                      styles.itemText,
                      isSelected(item) && styles.selectedItemText,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {isSelected(item) ? (
                    <MaterialIcons
                      name="check"
                      size={20}
                      color={palette.primaryStrong}
                    />
                  ) : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {hideError && !error.errorMsg ? null : (
          <ErrorMessage testID={testID} message={error.errorMsg} />
        )}
      </VStack>
    </View>
  );
}

SelectionInputField.defaultProps = {
  isRequired: false,
};

const styles = {
  componentContainer: {
    display: 'flex',
    width: '100%',
    marginTop: 0,
    marginBottom: 12,
    justifyContent: 'flex-start',
  },
  titleMsg: {
    marginBottom: 8,
    marginTop: 0,
    ...typeTokens.label,
    color: palette.text2,
  },
  selectBox: {
    minHeight: layout.inputHeight,
    borderRadius: radius.input,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: palette.borderField,
    backgroundColor: palette.surface,
  },
  selectBoxOpen: {
    borderWidth: 2,
    borderColor: palette.primaryStrong,
    paddingHorizontal: 15,
  },
  placeholderText: {
    ...typeTokens.body,
    color: palette.subtle,
    flex: 1,
  },
  selectedText: {
    ...typeTokens.bodyMedium,
    color: palette.text,
    flex: 1,
  },
  menu: {
    marginTop: 6,
    backgroundColor: palette.surface,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 8,
    ...shadow.card,
  },
  menuScroll: { maxHeight: 360 },
  searchBar: {
    height: 44,
    backgroundColor: palette.fieldFill,
    borderRadius: 10,
    paddingHorizontal: 14,
    marginBottom: 8,
    ...typeTokens.body,
    color: palette.text,
  },
  item: {
    minHeight: layout.touchTarget,
    paddingHorizontal: 14,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemText: {
    ...typeTokens.body,
    color: palette.text,
    flex: 1,
  },
  selectedItem: {
    backgroundColor: palette.primaryTint,
  },
  selectedItemText: {
    ...typeTokens.bodySemibold,
    color: palette.primaryText,
  },
  disabledItem: { opacity: 0.4 },
};

export default SelectionInputField;
