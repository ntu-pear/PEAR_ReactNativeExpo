// Libs
import { Text, TouchableOpacity } from 'react-native';
import { StyleSheet, View, Platform } from 'react-native';

// Configurations
import { palette, fonts } from 'app/config/theme';

function TabBar({
  testID = '',
  TABS = {},
  curTab = '',
  setCurTab = () => {},
  handleSwitchTab = () => {},
}) {
  // Switch between tabs
  const handleOnToggleViewMode = (mode) => {
    setCurTab(mode);
    handleSwitchTab(mode);
  };

  return (
    <View style={styles.optionsContainer} testID={testID}>
      {Object.keys(TABS).map((mode) => (
        <TouchableOpacity
          testID={`${testID}_${mode}`}
          key={mode}
          style={[
            styles.tab,
            ...(curTab == TABS[mode] ? [styles.selectedTab] : []),
          ]}
          onPress={() => handleOnToggleViewMode(TABS[mode])}
          activeOpacity={curTab == TABS[mode] ? 1 : 0.5}
        >
          <Text
            style={[
              styles.tabText,
              ...(curTab == TABS[mode] ? [styles.selectedTabText] : []),
            ]}
          >
            {mode}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// Left-aligned tabs, Inter Semi Bold 15, teal underline on the active tab.
const styles = StyleSheet.create({
  optionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    alignSelf: 'stretch',
    flexWrap: 'wrap',
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
    backgroundColor: palette.surface,
  },
  tab: {
    paddingVertical: 16,
    marginRight: 28,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  tabText: {
    fontFamily: fonts.semibold,
    fontSize: 18,
    color: palette.muted,
  },
  selectedTab: {
    borderBottomColor: palette.primaryStrong,
  },
  selectedTabText: {
    color: palette.primaryStrong,
  },
});

export default TabBar;
