import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { palette, fonts, radius, shadow, layout } from 'app/config/theme';
import Avatar from 'app/components/ui/Avatar';

// Edit screen layout (design screen 20): a centred white card on the screen
// background with a header (initials avatar, name, "Fields marked * are
// required"), the form, and a footer with the actions bottom-right.
export default function FormCard({
  title,
  avatarName,
  avatarUri,
  subtitle,
  children,
  actions,
  footerNote,
  scroll = true,
  testID,
}) {
  const card = (
    <View style={styles.card} testID={testID}>
      {title ? (
        <View style={styles.header}>
          {avatarName ? (
            <Avatar name={avatarName} uri={avatarUri} size={56} />
          ) : null}
          <View style={[styles.headerText, avatarName ? styles.gap : null]}>
            <Text style={styles.title} numberOfLines={2}>
              {title}
            </Text>
            {subtitle === undefined ? (
              <Text style={styles.subtitle}>
                Fields marked <Text style={styles.required}>*</Text> are
                required
              </Text>
            ) : subtitle ? (
              <Text style={styles.subtitle}>{subtitle}</Text>
            ) : null}
          </View>
        </View>
      ) : null}
      {children}
      {footerNote ? <View style={styles.note}>{footerNote}</View> : null}
      {actions ? <View style={styles.footer}>{actions}</View> : null}
    </View>
  );

  if (!scroll) return <View style={styles.screen}>{card}</View>;
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {card}
    </ScrollView>
  );
}

// Two fields side by side; a single child takes the full width.
export function FormRow({ children, style }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.row, style]}>
      {items.map((child, i) => (
        <View
          key={child.key ?? i}
          style={[styles.cell, i > 0 ? styles.cellGap : null]}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  content: { padding: 24, paddingTop: 32, paddingBottom: 48 },
  card: {
    width: '100%',
    maxWidth: layout.formCardMaxWidth,
    alignSelf: 'center',
    backgroundColor: palette.surface,
    borderRadius: radius.formCard,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 36,
    paddingVertical: 32,
    ...shadow.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 20,
    marginBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: palette.divider,
  },
  headerText: { flex: 1 },
  gap: { marginLeft: 14 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: palette.text },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: palette.text3,
    marginTop: 2,
  },
  required: { color: palette.now },
  row: { flexDirection: 'row', alignItems: 'flex-start', width: '100%' },
  cell: { flex: 1, minWidth: 0 },
  cellGap: { marginLeft: 20 },
  note: { marginTop: 8 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: palette.divider,
  },
});
