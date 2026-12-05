import React from 'react';
import { useState } from 'react';
import {
  Platform,
  Alert,
  StyleSheet,
  ActivityIndicator,
  View,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import userApi from 'app/api/user';
import routes from 'app/navigation/routes';
import { palette, layout, radius } from 'app/config/theme';

import AppButton from 'app/components/redesign/AppButton';
import ErrorMessage from 'app/components/ErrorMessage';
import Card from 'app/components/ui/Card';
import TextField from 'app/components/ui/TextField';
import Dropdown from 'app/components/ui/Dropdown';
import * as Yup from 'yup';
const MONTHS_CAPS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];
const MONTHS_TITLE = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const MONTH_NUM = [
  '01',
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
  '09',
  '10',
  '11',
  '12',
];

// Accepts: 15APR2002, 15-APR-2002, 15 apr 2002, 15-Apr-2002 (separators optional; case-insensitive)
const DOB_RE_COMPACT =
  /^(0?[1-9]|[12][0-9]|3[01])(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\d{4}$/i;

function isDobValid(input) {
  if (!input) return true; // optional field: empty is OK
  const compact = String(input)
    .trim()
    .replace(/[\s-]+/g, '')
    .toUpperCase(); // "15-apr-2002" -> "15APR2002"
  return DOB_RE_COMPACT.test(compact);
}

function dobToISO(input) {
  if (!input) return undefined;
  const compact = String(input)
    .trim()
    .replace(/[\s-]+/g, '')
    .toUpperCase(); // 15APR2002
  const m = compact.match(
    /^(0?[1-9]|[12][0-9]|3[01])(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)(\d{4})$/i,
  );
  if (!m) return undefined;
  const day = m[1].padStart(2, '0');
  const monCaps = m[2].toUpperCase();
  const year = m[3];
  const idx = MONTHS_CAPS.indexOf(monCaps);
  if (idx === -1) return undefined;
  const month = MONTH_NUM[idx]; // 01..12
  return `${year}-${month}-${day}`; // e.g., 2001-03-15
}
const ROLE_OPTIONS = [
  'Supervisor',
  'Guardian',
  'Doctor',
  'Caregiver',
  'Nurse',
].map((r) => ({ label: r, value: r }));

function ResetPasswordScreen(props) {
  const { navigation } = props;
  const [role, setRole] = useState('Supervisor');
  const [email, setEmail] = useState('');
  const [nric, setNric] = useState('');
  const [dob, setDob] = useState(''); // optional, user may type "15APR2002" or "15-Apr-2002"
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  // ✅ Yup: make DOB optional; validate format only if present
  const schema = Yup.object().shape({
    nric: Yup.string().trim().required('NRIC is a required field.'),
    email: Yup.string()
      .trim()
      .email('Invalid email address.')
      .required('Email is a required field.'),
    role: Yup.string().trim().required('Role is a required field.'),
    nric_DateOfBirth: Yup.string()
      .trim()
      .transform((v) => (v === '' ? undefined : v))
      .test(
        'valid-dob',
        'Use DD-MMM-YYYY (e.g., 07-Oct-2001) or compact like 07OCT2001',
        (v) => !v || isDobValid(v),
      ),
  });

  const validate = async () => {
    try {
      await schema.validate(
        { nric, email, role, nric_DateOfBirth: dob },
        { abortEarly: false },
      );
      setErrors({});
      return true;
    } catch (error) {
      const errorList = {};
      if (error.inner) {
        error.inner.forEach((e) => {
          if (e.path)
            errorList[
              e.path === 'nric_DateOfBirth' ? 'nric_DateOfBirth' : e.path
            ] = e.message;
        });
      }
      setErrors(errorList);
      return false;
    }
  };

  const onPressReset = async () => {
    const ok = await validate();
    if (!ok) return;

    setIsLoading(true);
    try {
      const payload = {
        nric: (nric || '').trim().toUpperCase(),
        email: (email || '').trim().toLowerCase(),
        roleName: (role || '').trim(), // keep exact labels as your dropdown
      };

      if (dob && isDobValid(dob)) {
        const iso = dobToISO(dob); // <-- convert here
        if (iso) payload.nric_DateOfBirth = iso; // "YYYY-MM-DD"
      }

      const result = await userApi.requestResetPassword(payload);

      if (!result?.ok) {
        const data = result?.data || {};
        let apiMsg =
          data?.message ||
          (Array.isArray(data?.detail)
            ? data.detail.map((d) => d.msg).join('\n')
            : null) ||
          (typeof data?.detail === 'string' ? data.detail : null) ||
          'Unable to request password reset.';

        if (apiMsg === 'Invalid Details') {
          apiMsg =
            'No user found with that NRIC, email, and role. Please double-check all three fields (role must match your account).';
        }
        setErrors({ api: apiMsg });
        setIsLoading(false);
        return;
      }

      const alertTxt =
        'Instructions to reset password have been sent to your email.';
      Platform.OS === 'web' ? alert(alertTxt) : Alert.alert(alertTxt);
      navigation.navigate(routes.WELCOME);
    } catch (e) {
      setErrors({ api: 'Unexpected error. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        testID="reset_password_screen"
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {/* Same width and vertical position as the login card */}
        <Card style={styles.card}>
          <TextField
            label="NRIC"
            required
            value={nric}
            onChangeText={(v) => setNric(v.trim().toUpperCase())}
            placeholder="S1234567A"
            autoCapitalize="characters"
            error={errors.nric}
          />

          <TextField
            label="Email"
            required
            value={email}
            onChangeText={setEmail}
            placeholder="jess@gmail.com"
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
          />

          {/* DOB (optional): typed as DD-MMM-YYYY or 15APR2002 */}
          <TextField
            label="Date of Birth"
            required
            value={dob}
            onChangeText={setDob}
            placeholder="DD-MMM-YYYY or 15APR2002"
            autoCapitalize="characters"
            rightIcon="calendar-today"
            error={errors.nric_DateOfBirth}
          />

          <Dropdown
            label="Role"
            required
            value={role}
            options={ROLE_OPTIONS}
            onChange={(itemValue) => setRole(itemValue)}
            placeholder="Select role"
            error={errors.role}
            testID="reset_role"
          />

          <ErrorMessage visible={'api' in errors} message={errors.api} />

          <View style={styles.buttonsContainer}>
            {isLoading ? (
              <ActivityIndicator color={palette.primaryStrong} />
            ) : (
              <AppButton
                title="Reset"
                color="green"
                onPress={onPressReset}
                disabled={isLoading}
              />
            )}
          </View>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: palette.background },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: Platform.OS === 'web' ? '50%' : '100%',
    maxWidth: layout.formCardMaxWidth,
    borderRadius: radius.formCard,
    paddingHorizontal: 44,
    paddingTop: 48,
    paddingBottom: 40,
  },
  buttonsContainer: {
    width: '100%',
    paddingTop: 8,
  },
});

export default ResetPasswordScreen;
