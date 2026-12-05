import React, { useState } from 'react';
import { Box, Icon, Text, HStack, VStack } from 'native-base';
import colors from 'app/config/redesign/colors';
import {
  Platform,
  Alert,
  TouchableOpacity,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useGetWeekDates } from 'app/hooks/useGetWeekDate';

// API
import scheduleAPI from 'app/api/schedule';
import routes from 'app/navigation/routes';

// Schedule generation flow (existence check, confirm, generate, result
// alerts). Shared by ConfigCard and the redesigned Config "Generate Schedule"
// panel. generate(checkWeek) takes one of the useGetWeekDates() strings.
export function useScheduleGenerator() {
  const { thisWeek, nextWeek, weekAfterNext } = useGetWeekDates();
  const navigation = useNavigation();
  const [isScheduleAvail, setIsScheduleAvail] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      checkSchedule();
    }, []),
  );

  const checkSchedule = async () => {
    const response = await scheduleAPI.getPatientWeeklySchedule();
    const scheduleData =
      response?.data?.data ?? response?.data?.Data ?? response?.data;

    if (scheduleData === null) {
      setIsScheduleAvail(false);
    } else {
      setIsScheduleAvail(true);
    }
  };

  const generate = async (checkWeek) => {
    if (isScheduleAvail) {
      const alertTitle = 'Schedule already exists, continue to generate?';

      // Prompt the user to confirm if they want to continue
      Alert.alert(alertTitle, '', [
        {
          text: 'No', // Do nothing if the user chooses "No"
          style: 'cancel',
          onPress: () => {
            console.log('User chose not to continue');
          },
        },
        {
          text: 'Yes', // Proceed with the code if the user chooses "Yes"
          onPress: async () => {
            await continueGeneratingSchedule(checkWeek); // Call the continuation function
          },
        },
      ]);
    } else {
      await continueGeneratingSchedule(checkWeek); // Directly continue if no schedule is available
    }
  };

  // Function to handle the continuation of the code
  const continueGeneratingSchedule = async (checkWeek) => {
    setIsScheduleAvail(true); // To see it as available after first instance
    let result = null;

    switch (checkWeek) {
      case thisWeek:
        result = await scheduleAPI.generateScheduleV1();
        break;

      case nextWeek:
        // result =
        break;

      case weekAfterNext:
        // result =
        break;

      default:
        break;
    }

    if (result && result.ok) {
      console.log('Schedule for this week generated');
      const alertTitle =
        'Schedule for this week generated' + '\n(' + checkWeek + ')';

      Alert.alert(alertTitle, '', [
        {
          text: 'OK',
          onPress: () => {
            Alert.alert(
              'Do you want to view the schedule?\n(redirected to dashboard)',
              '',
              [
                {
                  text: 'No',
                  style: 'cancel',
                },
                {
                  text: 'Yes',
                  onPress: () => navigation.navigate(routes.DASHBOARD_SCREEN),
                },
              ],
            );
          },
        },
      ]);
    } else if (!result) {
      Alert.alert(
        'Generate schedule',
        'Tablet can generate this week only (GET /schedule/generate/). Next week and later are not wired yet.',
      );
    } else {
      const detail =
        result.data?.Message ||
        result.data?.message ||
        result.problem ||
        `HTTP ${result.status || 'error'}`;
      Alert.alert('Could not generate schedule', String(detail));
    }
  };

  return { generate, thisWeek, nextWeek, weekAfterNext };
}

function ConfigCard(props) {
  const { vectorIconComponent, text, checkWeek } = props;
  const { generate } = useScheduleGenerator();
  const handleOnPress = () => generate(checkWeek);

  return (
    <TouchableOpacity onPress={handleOnPress}>
      <VStack style={styles.VStackOuter}>
        <Box style={styles.CardBoxContainer}>
          <VStack style={styles.VStackInner}>
            <HStack style={styles.HStackWrapper}>
              <Icon
                as={{ ...vectorIconComponent }}
                top="3"
                left="2"
                color={colors.black}
                size="50"
              />
              <Text style={styles.TextContent}>{text}</Text>
            </HStack>
          </VStack>
        </Box>
      </VStack>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  CardBoxContainer: {
    borderRadius: 10,
    borderWidth: Platform.OS === 'web' ? null : 1,
    borderColor: colors.grey_lighter,
    minWidth: '100%',
    minHeight: Platform.OS === 'web' ? null : 20,
  },
  VStackOuter: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 5,
  },
  VStackInner: {
    width: '100%',
    space: 4,
    flexWrap: 'wrap',
    marginBottom: 25,
  },
  TextContent: {
    alignSelf: 'flex-start',
    fontSize: 19,
    marginTop: Platform.OS === 'web' ? 2 : 28,
    marginLeft: 19,
    color: colors.black,
  },
  HStackWrapper: {
    space: 5,
    alignItems: 'center',
  },
});

export default ConfigCard;
