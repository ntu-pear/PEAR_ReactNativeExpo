// Libs
import React, { useState, useContext, useEffect, useCallback } from 'react';
import {
  ScrollView,
  KeyboardAvoidingView,
  useWindowDimensions,
  View,
  StyleSheet,
  Image,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Text,
} from 'react-native';
import { Center, Icon, Box } from 'native-base';
import { MaterialIcons } from '@expo/vector-icons';
import jwt_decode from 'jwt-decode';
import patientDraft from 'app/utility/patientDraft';
import requestDeadline from 'app/utility/requestDeadline';
import { canUseMobile } from 'app/utility/mobileAccess';
import AuthContext from 'app/auth/context';
import authStorage from 'app/auth/authStorage';

// Configurations
import errors from 'app/config/errors';

// Navigation
import routes from 'app/navigation/routes';

// Hooks
import useApiHandler from 'app/hooks/useApiHandler';

// Utilities
import { parseSelectOptions } from 'app/utility/miscFunctions';

// APIs
import userApi from 'app/api/user';

// Components
import AppButton from 'app/components/redesign/AppButton';
import ErrorMessage from 'app/components/redesign/ErrorMessage';
import LoadingWheel from 'app/components/LoadingWheel';
import InputField from 'app/components/redesign/InputField';
import SensitiveInputField from 'app/components/redesign/SensitiveInputField';
import SelectionInputField from 'app/components/redesign/SelectionInputField';
import LoginBackground from 'app/components/ui/LoginBackground';
import { palette, fonts, radius, shadow, layout } from 'app/config/theme';

function WelcomeScreen(props) {
  const { navigation } = props;
  const compact = useWindowDimensions().width < 600;
  const apiHandlerHook = useApiHandler();

  // User auth context
  const authContext = useContext(AuthContext);

  // States for input field values
  const [username, setUsername] = useState('');
  const [userRole, setUserRole] = useState('Supervisor');
  const [password, setPassword] = useState('');

  // States related to API call
  const [isLoading, setIsLoading] = useState(false);
  const [isRetry, setIsRetry] = useState(false);
  const [statusCode, setStatusCode] = useState(200);
  const [isError, setIsError] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Screen error state: This = true when the child components report error(input fields)
  // Enables use of dynamic rendering of components when the page error = true/false.
  const [isInputErrors, setIsInputErrors] = useState(false);

  // Input error states (Child components)
  // This records the error states of each child component (ones that require tracking).
  const [isUsernameError, setIsUsernameError] = useState(false);
  const [isPasswordError, setIsPasswordError] = useState(false);

  // This useEffect enables the page to show correct error checking.
  // The main isInputErrors is responsible for the error state of the screen.
  // This state will be true whenever any child input components are in error state.
  useEffect(() => {
    setIsInputErrors(isUsernameError || isPasswordError);
  }, [isUsernameError, isPasswordError]);

  // User roles for select field
  const listOfUserRoles = parseSelectOptions([
    'Supervisor',
    'Guardian',
    'Doctor',
    'Caregiver',
    'Nurse',
  ]);

  // Start login process when user presses login button
  const onPressLogin = async () => {
    Keyboard.dismiss();
    if (isLoading) {
      return;
    }
    if (!username.trim() || !password) {
      setIsError(true);
      setErrorMsg(errors.emptyParameters);
      return;
    }
    setIsLoading(true);
    setIsError(false);
    try {
      const result = await requestDeadline(
        userApi.loginUser({
          email: username.trim().toLowerCase(),
          role: userRole,
          password,
        }),
      );
      if (!result?.ok) {
        setIsError(true);
        setStatusCode(result?.status ?? 0);
        setErrorMsg(result?.data?.message || errors.loginError);
        return;
      }
      await requestDeadline(patientDraft.clearDraft());
      const me = await requestDeadline(userApi.getUser());
      if (!me?.ok) {
        setIsError(true);
        setStatusCode(me?.status ?? 0);
        setErrorMsg(me?.data?.message || 'Could not load profile');
        return;
      }
      if (!canUseMobile(me.data)) {
        try {
          await requestDeadline(userApi.logoutUser());
        } catch (error) {
          /* clear the local session below */
        }
        await authStorage.removeToken();
        setIsError(true);
        setStatusCode(403);
        setErrorMsg(
          'Mobile access is available to caregivers, supervisors and doctors. This account can use the web application.',
        );
        return;
      }
      authContext.setUser(me.data);
      setStatusCode(result.status);
      setErrorMsg('');
    } catch (requestError) {
      setIsError(true);
      setStatusCode(0);
      setErrorMsg('Unable to sign in. Check the VPN connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUsernameError = useCallback((state) => {
    setIsUsernameError(state);
  }, []);

  const handlePasswordError = useCallback((state) => {
    setIsPasswordError(state);
  }, []);

  return (
    <View style={styles.background}>
      <LoginBackground />

      <TouchableWithoutFeedback
        onPress={() => {
          if (Platform.OS !== 'web' || navigator.userAgent.includes('Mobile')) {
            Keyboard.dismiss();
          }
        }}
      >
        <View testID={'loginContentContainer'} style={styles.overlay}>
          <KeyboardAvoidingView
            style={{ flex: 1, width: '100%' }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              contentContainerStyle={styles.formContainer}
            >
              <Center w="100%">
                <View
                  style={[
                    styles.credentialsContainer,
                    {
                      paddingHorizontal: compact ? 24 : 72,
                      paddingBottom: compact ? 32 : 56,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.logoContainer,
                      { paddingVertical: compact ? 16 : 32 },
                    ]}
                  >
                    <Image
                      source={require('../assets/pear_v2.png')}
                      style={[
                        styles.logo,
                        compact ? { width: 64, height: 96 } : null,
                      ]}
                    />
                    <Text style={styles.tagLine}>PEAR</Text>
                  </View>
                  <View style={styles.inputContainer}>
                    <InputField
                      testID="username"
                      autoCapitalize="none"
                      isRequired
                      showTitle={false}
                      title="Email"
                      value={username}
                      onChangeText={setUsername}
                      onEndEditing={handleUsernameError}
                      rounded
                      InputLeftElement={
                        <Icon
                          as={<MaterialIcons name="person" />}
                          size={6}
                          ml="5"
                          color={palette.muted}
                        />
                      }
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <SensitiveInputField
                      testID="password"
                      isRequired
                      showTitle={false}
                      title="Password"
                      value={password}
                      onChangeText={setPassword}
                      onEndEditing={handlePasswordError}
                      rounded
                      InputLeftElement={
                        <Icon
                          as={<MaterialIcons name="lock" />}
                          size={6}
                          ml="5"
                          color={palette.muted}
                        />
                      }
                    />
                  </View>
                  <View style={styles.buttonsContainer}>
                    {isLoading ? (
                      <LoadingWheel />
                    ) : (
                      <AppButton
                        title="Login"
                        color="green"
                        onPress={onPressLogin}
                        style={styles.loginButton}
                        textStyle={styles.loginText}
                        testID="login"
                        //isDisabled={isInputErrors} //for login button validation
                      />
                    )}
                  </View>
                  <Box>
                    {isError ? (
                      <ErrorMessage message={errorMsg} testID={'loginError'} />
                    ) : null}
                  </Box>
                  <View>
                    <Text
                      style={styles.forgotPassword}
                      onPress={() => navigation.navigate(routes.RESET_PASSWORD)}
                    >
                      Forgot Password?
                    </Text>
                  </View>
                </View>
              </Center>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </TouchableWithoutFeedback>
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    backgroundColor: palette.background,
  },
  overlay: {
    flex: 1,
    width: '100%',
  },
  formContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  buttonsContainer: {
    width: '100%',
    paddingTop: 8,
    paddingBottom: 4,
  },
  // Login card: radius 28, strong shadow, no border; same width as the
  // Reset Password card.
  credentialsContainer: {
    backgroundColor: palette.surface,
    width: '100%',
    maxWidth: layout.formCardMaxWidth,
    paddingTop: 24,
    borderRadius: radius.formCard,
    ...shadow.strong,
  },
  logo: {
    width: 84,
    height: 126,
    tintColor: palette.text2,
  },
  logoContainer: {
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  tagLine: {
    fontFamily: fonts.extrabold,
    marginTop: 16,
    fontSize: 38,
    letterSpacing: 1,
    color: palette.text2,
  },
  loginButton: {
    borderRadius: radius.pill,
    minHeight: 60,
  },
  loginText: { fontSize: 19, lineHeight: 24 },
  forgotPassword: {
    fontFamily: fonts.regular,
    fontSize: 17,
    color: palette.text2,
    textDecorationLine: 'underline',
    alignSelf: 'center',
    marginTop: 16,
    paddingVertical: 12,
  },
  inputContainer: {
    display: 'flex',
    width: '100%',
    justifyContent: 'flex-start',
    marginBottom: 4,
  },
});

export default WelcomeScreen;
