// Libs
import React, { useState, useEffect } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { Icon, VStack } from 'native-base';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialIcons } from '@expo/vector-icons';

// Configuration
import { palette, fonts, radius, layout } from 'app/config/theme';

// Hook
import formatDateTime from 'app/hooks/useFormatDateTime.js';

// Components
import ErrorMessage from 'app/components/ErrorMessage';
import RequiredIndicator from 'app/components/redesign/RequiredIndicator';

// Utilities
import { formatDate, formatTimeAMPM } from 'app/utility/miscFunctions';

function DateInputField({
  testID = '',
  isRequired,
  selectionMode,
  title,
  handleFormData,
  value,
  minimumInputDate,
  maximumInputDate,
  onChildData,
  hideDayOfWeek,
  mode = 'date',
  placeholder = mode == 'date' ? 'Select date' : 'Select time',
  allowNull = false,
  dateForTime,
  centerDate = false,
}) {
  const [show, setShow] = useState(false);

  // This state is used to track if the component is in its first render
  const [isFirstRender, setIsFirstRender] = useState(true);

  // This state is used to track the error state of this component via validation
  const [isError, setIsError] = useState({
    error: false,
    errorMsg: '',
  });

  // Earliest year user can be born (150 years ago)
  const minimumDOB = new Date();
  minimumDOB.setFullYear(minimumDOB.getFullYear() - 150);

  // Maximum date is today (no restriction on how recent DOB can be)
  const maximumDOB = new Date();

  // Validation function for user input:
  // Error if:
  // 1) required but empty
  const validation = (candidate = value) => {
    let message = '';
    if (
      isRequired &&
      (candidate == null || Number.isNaN(new Date(candidate).getTime()))
    ) {
      message = 'This field cannot be empty';
    } else {
      message = '';
    }
    setIsError({
      ...isError,
      error: message ? true : false,
      errorMsg: message,
    });
  };

  const onChangeData = (event, selected) => {
    setShow(false);
    if (event == null || event.type != 'dismissed') {
      handleFormData(selected);
      validation(selected);
    }
  };

  const showPicker = () => {
    setShow(true);
  };

  // This useEffect is used to track if the component is in its first render. This is mainly used to
  // ensure that the submission blocking in the parent component is active (as it is first rendered, user will not
  // likely have filled anything). This also ensures that since there is no input yet, the component error message
  // does not show until the user focuses and violates the validation with their input.
  useEffect(() => {
    onChildData ? onChildData(isFirstRender || isError.error) : null;
    setIsFirstRender(false);
    setIsError({
      ...isError,
      // error: isRequired && value.length === 0,
      error: isRequired && (value === '' || value === null),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // This is used to update the parent component that there is a validation error
  // validation passed via the onChildData prop.
  useEffect(() => {
    if (!isFirstRender) {
      onChildData ? onChildData(isError.error) : null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isError, onChildData]);

  const setFieldText = () => {
    if (value != null) {
      return mode == 'date'
        ? formatDateTime(value, true)
        : formatTimeAMPM(value);
    } else {
      return placeholder;
    }
  };

  const clearDate = () => {
    value = null;
    onChangeData(null, null);
  };

  return (
    <View testID={testID} style={styles.componentContainer}>
      {title ? (
        <Text style={styles.titleMsg}>
          {title}:{isRequired ? <RequiredIndicator /> : ''}
        </Text>
      ) : (
        <></>
      )}
      <View style={styles.dateWrapper}>
        <TouchableOpacity
          style={[
            styles.dateContainer,
            { alignItems: allowNull && !centerDate ? 'flex-start' : 'center' },
          ]}
          onPress={showPicker}
        >
          <Text
            style={[
              styles.textField,
              value == null ? styles.placeholder : null,
            ]}
          >
            {setFieldText()}
          </Text>
        </TouchableOpacity>
        {allowNull && value != null ? (
          <TouchableOpacity
            testID={`${testID}_input`}
            onPress={clearDate}
            disabled={value == null}
            activeOpacity={value == null ? 1 : 0.5}
            style={styles.resetIcon}
            accessibilityLabel="Clear"
          >
            <Icon
              as={<MaterialIcons name="close" />}
              size={5}
              color={palette.muted}
            />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={showPicker}
            style={styles.resetIcon}
            accessibilityLabel={mode == 'date' ? 'Pick date' : 'Pick time'}
          >
            <MaterialIcons
              name={mode == 'date' ? 'calendar-today' : 'access-time'}
              size={20}
              color={palette.text3}
            />
          </TouchableOpacity>
        )}
      </View>
      {show && (
        <DateTimePicker
          testID={`${testID}_picker`}
          value={value || dateForTime || new Date()}
          display="default"
          mode={mode}
          onChange={onChangeData}
          // if the selection mode is set to Date of Birth (DOB), fixed max and min years will be specified
          // else, the minimumInputDate and maximumInputDate will be used.
          // if there is no minimumInputDate or maximumInputDate specified in the prop, default DateTimePicker min and max dates will be used.
          minimumDate={selectionMode === 'DOB' ? minimumDOB : minimumInputDate}
          maximumDate={selectionMode === 'DOB' ? maximumDOB : maximumInputDate}
        />
      )}
      {isError.errorMsg ? (
        <ErrorMessage
          testID={`${testID}_error`}
          message={isError.errorMsg}
          visible={true}
        />
      ) : null}
    </View>
  );
}

DateInputField.defaultProps = {
  isRequired: false,
  selectionMode: 'default',
  value: new Date(),
};

const styles = StyleSheet.create({
  componentContainer: {
    flexDirection: 'column',
    marginTop: 0,
    marginBottom: 12,
    justifyContent: 'flex-start',
  },
  titleMsg: {
    marginBottom: 8,
    marginTop: 0,
    color: palette.text2,
    fontFamily: fonts.semibold,
    fontSize: 14,
  },
  textField: {
    textAlign: 'left',
    color: palette.text,
    fontFamily: fonts.regular,
    fontSize: 15,
    paddingHorizontal: 14,
  },
  placeholder: { color: palette.subtle },
  dateWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    height: layout.inputHeight,
    borderWidth: 1,
    borderRadius: radius.input,
    borderColor: palette.borderField,
    backgroundColor: palette.surface,
  },
  dateContainer: {
    flex: 1,
    height: layout.inputHeight,
    justifyContent: 'center',
  },
  resetIcon: {
    width: layout.touchTarget,
    minHeight: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
});

export default DateInputField;
