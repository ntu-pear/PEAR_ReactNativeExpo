// All colors to be defined here for re-usability.
// Values now come from the redesign tokens in app/config/theme.js; the key
// names are kept so every existing screen picks up the new palette.
import { palette } from 'app/config/theme';

export default {
  //neutral colours
  black_darker: palette.text,
  black: palette.text2, //for icons and main text
  grey: palette.muted, //for dark button backgrounds & input component title messages
  grey_lighter: palette.border, //for border colors
  grey_lightest: palette.fieldFill, //for input backgrounds eg. searchbar
  white: palette.white, //for backgrounds and text on dark backgrounds

  //green primary colors (PEAR teal)
  green: palette.primary, //for button backgrounds and icons
  green_lighter: palette.primarySoft,
  green_lightest: palette.primaryTint, //for card/item backgrounds

  //pink primary colors (accent)
  pink: palette.navActive, //for icons & other contrasts
  pink_lighter: '#F7A3A1',
  pink_lightest: palette.todayFill, //for card/item backgrounds

  //error management
  red: palette.now, //for error texts

  // Status chips: tinted fill + dark text. Never white on grey_lighter.
  purple_lightest: '#F3E5F5',

  // Redesign additions
  background: palette.background,
  border: palette.border,
  textMuted: palette.muted,
};
