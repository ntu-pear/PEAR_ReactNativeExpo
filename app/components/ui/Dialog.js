import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { palette, type, radius, shadow, layout } from 'app/config/theme';

// Centred white dialog, radius 22, close (X) top-right, scrim behind.
// Never stack a popup on another popup: render confirmations inside `children`.
function Dialog({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = '76%',
  maxWidth = 720,
  closeOnScrim = true,
  style,
  testID,
}) {
  return (
    <Modal
      visible={!!visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.scrim}>
          <TouchableWithoutFeedback
            onPress={closeOnScrim ? onClose : undefined}
            accessible={false}
          >
            <View style={StyleSheet.absoluteFill} />
          </TouchableWithoutFeedback>
          <View
            style={[styles.card, { width, maxWidth }, style]}
            testID={testID}
          >
            {title || onClose ? (
              <View style={styles.header}>
                <View style={styles.headerText}>
                  {title ? <Text style={styles.title}>{title}</Text> : null}
                  {subtitle ? (
                    <Text style={styles.subtitle}>{subtitle}</Text>
                  ) : null}
                </View>
                {onClose ? (
                  <TouchableOpacity
                    onPress={onClose}
                    style={styles.close}
                    accessibilityLabel="Close"
                    testID={testID ? `${testID}_close` : undefined}
                  >
                    <MaterialIcons
                      name="close"
                      size={22}
                      color={palette.text2}
                    />
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}
            {children}
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrim: {
    flex: 1,
    backgroundColor: palette.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: palette.surface,
    borderRadius: radius.dialog,
    padding: 24,
    maxHeight: '90%',
    ...shadow.dialog,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerText: { flex: 1, paddingRight: 12 },
  title: { ...type.cardHeading, color: palette.text },
  subtitle: { ...type.small, fontSize: 14, color: palette.text3, marginTop: 4 },
  close: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    borderRadius: 12,
    backgroundColor: palette.fieldFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: palette.divider,
    paddingTop: 16,
    marginTop: 16,
  },
});

export default Dialog;
