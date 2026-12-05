import { palette, fonts } from 'app/config/theme';

// Shared native-stack header (CLAUDE.md "Top bar"): white, bottom border,
// back arrow + title at 19 Medium on the left.
const stackScreenOptions = {
  headerTitleAlign: 'left',
  headerBackTitleVisible: false,
  headerTintColor: palette.text,
  headerStyle: { backgroundColor: palette.surface },
  headerShadowVisible: true,
  headerTitleStyle: {
    fontFamily: fonts.medium,
    fontSize: 19,
    color: palette.text,
  },
  contentStyle: { backgroundColor: palette.background },
};

export default stackScreenOptions;
