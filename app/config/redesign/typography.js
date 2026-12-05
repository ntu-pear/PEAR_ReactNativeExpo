// typography.js
// Inter (loaded in App.js via @expo-google-fonts/inter). Each weight is its own
// font family, so no fontWeight is set here (Android ignores weight for
// custom fonts and can fall back to a synthetic bold).
import { fonts } from 'app/config/theme';

export default {
  baseFontFamily: fonts.regular,
  heading1: { fontFamily: fonts.bold, fontSize: 24 },
  heading2: { fontFamily: fonts.semibold, fontSize: 20 },
  subheading1: { fontFamily: fonts.regular, fontSize: 16 },
  subheading1Medium: { fontFamily: fonts.medium, fontSize: 16 },
  subheading1SemiBold: { fontFamily: fonts.semibold, fontSize: 16 },
  body1: { fontFamily: fonts.regular, fontSize: 14 },
  body1Regular: { fontFamily: fonts.regular, fontSize: 14 },
  body1Medium: { fontFamily: fonts.medium, fontSize: 14 },
  body1SemiBold: { fontFamily: fonts.semibold, fontSize: 14 },
  body2: { fontFamily: fonts.regular, fontSize: 12 },
  body2Medium: { fontFamily: fonts.medium, fontSize: 12 },
};
