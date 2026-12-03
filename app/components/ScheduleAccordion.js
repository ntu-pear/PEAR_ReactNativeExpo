// Libs
import {
  AspectRatio,
  Box,
  Center,
  Divider,
  Image,
  ScrollView,
  Stack,
  Text,
  VStack,
} from 'native-base';
import React, { useEffect, useState, useRef } from 'react';
import { View, Platform, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Accordion from 'react-native-collapsible/Accordion';
import Icon from 'react-native-vector-icons/FontAwesome';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// Configurations
import routes from 'app/navigation/routes';
import colors from 'app/config/colors';
import typography from 'app/config/typography';

// API
// import scheduleAPI from 'app/api/schedule';

import ConfigCard from './ConfigCard';
import { useGetWeekDates } from 'app/hooks/useGetWeekDate';

// compact: render the headers as plain list rows that match the Config
// screen's link rows (same height, text size and pale teal fill). The default
// look (large solid teal headers) is unchanged.
function ScheduleAccordion({ compact = false }) {
  const { thisWeek, nextWeek, weekAfterNext } = useGetWeekDates();
  const [activeSections, setActiveSections] = useState([]);
  const [sections, setSections] = useState([]);

  const handleScheduleOnPress = () => {
    return (
      <View>
        <VStack flexWrap="wrap" mb="1">
          <ConfigCard
            checkWeek={thisWeek}
            vectorIconComponent={<MaterialCommunityIcons name="calendar" />}
            text={'This Week (' + thisWeek + ')'}
          />
          <ConfigCard
            checkWeek={nextWeek}
            vectorIconComponent={<MaterialCommunityIcons name="calendar" />}
            text={'Next week (' + nextWeek + ')'}
          />
          <ConfigCard
            checkWeek={weekAfterNext}
            vectorIconComponent={<MaterialCommunityIcons name="calendar" />}
            text={'2 Weeks later (' + weekAfterNext + ')'}
          />
        </VStack>
      </View>
    );
  };

  const handleOnPress = (title) => {
    switch (title) {
      case 'Generate Schedule':
        return handleScheduleOnPress();
      case 'Others':
        return null;
      default:
        return null;
    }
  };

  useEffect(() => {
    setSections([
      {
        title: 'Generate Schedule',
      },
      {
        title: 'Others',
      },
    ]);
  }, []);

  function renderHeader(section, _, isActive) {
    if (compact) {
      return (
        <View style={styles.compactHeader}>
          <Text style={styles.compactTitle}>{section.title}</Text>
          <MaterialCommunityIcons
            name={isActive ? 'chevron-up' : 'chevron-down'}
            size={24}
            color={colors.green}
          />
        </View>
      );
    }
    return (
      <View style={styles.accordHeader}>
        <Text style={styles.accordTitle}>{section.title}</Text>
        <Icon
          name={isActive ? 'chevron-up' : 'chevron-down'}
          size={30}
          color={colors.white}
        />
      </View>
    );
  }

  function renderContent(section, _, isActive) {
    return (
      <View style={styles.accordBody}>{handleOnPress(section.title)}</View>
    );
  }

  return (
    <Accordion
      align="top"
      sections={sections}
      activeSections={activeSections}
      renderHeader={renderHeader}
      renderContent={renderContent}
      onChange={(sections) => setActiveSections(sections)}
      sectionContainerStyle={
        compact ? styles.compactContainer : styles.accordContainer
      }
    />
  );
}

// Accordion styles
const styles = StyleSheet.create({
  accordContainer: {
    paddingBottom: 4,
  },
  accordHeader: {
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.green,
  },
  accordTitle: {
    fontSize: 30,
    paddingTop: 15,
    fontWeight: 'bold',
    color: colors.white,
    marginHorizontal: '2%',
  },
  compactContainer: {},
  compactHeader: {
    marginHorizontal: 16,
    marginVertical: 6,
    paddingHorizontal: 16,
    minHeight: 56,
    borderRadius: 8,
    backgroundColor: colors.green_lightest,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compactTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '400',
    color: colors.black,
    flexShrink: 1,
  },
  accordBody: {
    fontFamily: typography.baseFontFamily,
  },
});

export default ScheduleAccordion;
