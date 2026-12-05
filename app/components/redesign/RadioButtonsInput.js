// Libs
import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';

// Configurations
import { palette, type, radius, layout, shadow } from 'app/config/theme';

// Components
import ErrorMessage from 'app/components/ErrorMessage';
import RequiredIndicator from 'app/components/redesign/RequiredIndicator';

function RadioButtonInput({
  testID = '',
  isRequired,
  title,
  value,
  dataArray,
  onChangeData,
  onChildData,
}) {
  // This state is used to track if the component is in its first render
  const [isFirstRender, setIsFirstRender] = useState(true);

  // This state is used to track the error state of this component via validation
  const [isError, setIsError] = useState({
    error: false,
    errorMsg: '',
  });

  const validation = () => {
    let message = '';
    if (isRequired && (value === null || value === undefined)) {
      message = 'Please select one option.';
    } else {
      message = '';
    }
    setIsError({
      ...isError,
      error: message ? true : false,
      errorMsg: message,
    });
  };

  const onChangeSelection = (selectionData) => {
    onChangeData(selectionData);
    validation();
  };

  // This useEffect is used to track if the component is in its first render. This is mainly used to
  // ensure that the submission blocking in the parent component is active (as it is first rendered, user will not
  // likely have filled anything). This also ensures that since there is no input yet, the component error message
  // does not show until the user focuses and violates the validation with their input.
  // useEffect(() => {
  //   onChildData ? onChildData(isFirstRender || isError.error) : null;
  //   setIsFirstRender(false);
  //   setIsError({
  //     ...isError,
  //     error: isRequired && value.length === 0,
  //   });
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, []);
  useEffect(() => {
    onChildData ? onChildData(isFirstRender || isError.error) : null;
    setIsFirstRender(false);
    setIsError({
      ...isError,
      error: isRequired && (value === null || value === undefined),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isFirstRender) {
      onChildData ? onChildData(isError.error) : null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isError, onChildData]);

  // Redesign: segmented toggle (grey track, selected segment white with a
  // small shadow and primaryText) in place of radio buttons.
  return (
    <View testID={testID} style={styles.componentContainer}>
      <Text style={styles.titleMsg}>
        {title}
        {isRequired ? <RequiredIndicator /> : ''}
      </Text>
      <View style={styles.track} accessibilityRole="radiogroup">
        {dataArray.map((item) => {
          const selected = value === item.value;
          return (
            <TouchableOpacity
              testID={`${testID}_${item.label.replace(/\\s+/g, '')}`}
              key={String(item.value)}
              onPress={() => onChangeSelection(item.value)}
              accessibilityRole="radio"
              accessibilityLabel={item.label}
              accessibilityState={{ selected }}
              style={[styles.segment, selected ? styles.segmentSel : null]}
            >
              <Text style={[styles.text, selected ? styles.textSel : null]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {isError.errorMsg ? (
        <ErrorMessage message={isError.errorMsg} visible={true} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  componentContainer: {
    width: '100%',
    marginBottom: 12,
  },
  titleMsg: {
    ...type.label,
    color: palette.text2,
    marginBottom: 8,
  },
  track: {
    flexDirection: 'row',
    backgroundColor: palette.track,
    borderRadius: radius.input,
    padding: 4,
    minHeight: layout.inputHeight,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    minHeight: layout.touchTarget,
    paddingHorizontal: 8,
  },
  segmentSel: { backgroundColor: palette.surface, ...shadow.segment },
  text: { ...type.body, color: palette.text3, textAlign: 'center' },
  textSel: {
    fontFamily: type.bodySemibold.fontFamily,
    color: palette.primaryText,
  },
});

export default RadioButtonInput;
