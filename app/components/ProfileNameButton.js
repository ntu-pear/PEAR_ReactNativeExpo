import React, { useEffect, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Platform,
  StyleSheet,
  Image,
  ToastAndroid,
} from 'react-native';
import { Text, VStack } from 'native-base';
import typography from 'app/config/typography';
import DefaultImage from 'app/assets/placeholder.png';
import colors from 'app/config/colors';
import { formatDate } from 'app/utility/miscFunctions';

function ProfileNameButton({
  testID='',
  profilePicture,
  profileLineOne,
  profileLineTwo,
  isPatient,
  size,
  isVertical,
  handleOnPress,
  isActive=null,
  startDate=null,
  wrapperStyle,
  textContainerStyle,
  contentStyle,
}) {

  // Reset error if profile picture uri changes
  useEffect(() => {
    setIsError(false);
  }, [profilePicture])

  const [isError, setIsError] = useState(false);

  const containerStyle = isVertical
    ? styles.ContentWrapperVertical
    : styles.ContentWrapperHorizontal;

  const profilePictureStyle = styles.ProfilePicture;
  const textLayoutStyle = styles.TextContainer;

  const customProfilePictureStyle = {
    ...profilePictureStyle,
    borderRadius: 100,
    height: size,
    width: size,
  };

  const customTextContainerStyle = {
    ...textLayoutStyle,
    marginLeft: isVertical ? null : 30,
  };

  const handleProfilePicError = (e) => {
    //ToastAndroid.show(('Error loading profile picture for ' + profileLineOne.trim()), ToastAndroid.SHORT)
    setIsError(true);
  }

  // Check if profile picture is valid (not null, undefined, empty string, whitespace, or literal "string")
  const hasValidProfilePicture = 
    profilePicture && 
    typeof profilePicture === "string" && 
    profilePicture.trim().length > 0 &&
    profilePicture.trim().toLowerCase() !== "string";
  
  return (
    <View style={wrapperStyle} alignItems="center">
      <TouchableOpacity testID={testID} onPress={handleOnPress}>
        <View style={[containerStyle, contentStyle]}>
          <Image
            style={customProfilePictureStyle}
            alt={isPatient === true ? 'patient_image' : 'user_image'}
            onError={handleProfilePicError}
            // Fallback to assets/placeholder.png if no valid picture or error occurred
            source={
              hasValidProfilePicture && !isError
                ? { uri: profilePicture }
                : DefaultImage
            }
          />
          <View style={[customTextContainerStyle, textContainerStyle]}>
            {profileLineOne ? (
              <Text
              style={[
                styles.DefaultText,
                styles.NameText,
                ...(isVertical ? [{ textAlign: 'center' }] : []),
                //{ flexShrink: 1, flexWrap: 'wrap' },
              ]}
              numberOfLines={2}
              ellipsizeMode="tail"
              fontSize={size / 4}
            >
                {profileLineOne.trim()}
              </Text>
            ) 
            : null}
            {profileLineTwo ? (
              <Text style={[styles.DefaultText, ...isVertical ? [{textAlign: 'center'}] : []]} fontSize={size / 6}>
                {profileLineTwo.trim()}
              </Text>
            ) : null}
            {startDate != null ? (
              <Text style={styles.DefaultText} fontSize={size / 6}>
                Start date: {formatDate(new Date(startDate))}
              </Text>
            ) : null}
            {isActive != null ? (
              <Text style={styles.DefaultText} fontSize={size / 6} color={isActive ? colors.green : colors.red}>
                {isActive ? 'Active' : 'Inactive'}
              </Text>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
}

ProfileNameButton.defaultProps = {
  isVertical: true,
  isPatient: false,
  size: 65,
};

const styles = StyleSheet.create({
  ContentWrapperVertical: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: '5%',
    paddingTop: '6%',
  },
  ContentWrapperHorizontal: {
    paddingBottom: '4%',
    paddingTop: '6%',
    flexDirection: 'row',
    alignItems: 'center',
    //flex: 1,
    width: '100%',

  },
  ProfilePicture: {
    height: 300,
    width: 300,
    borderRadius: 100,
  },
  DefaultText: {
    fontFamily: typography.baseFontFamily,
  },
  NameText: {
    fontWeight: 'bold',
    fontSize: 18,
  },
  TextContainer: {
    justifyContent: 'flex-start',
    marginLeft: 16,
    //flexShrink: 1,
    //flexGrow:1,
    minWidth:0,
  },
});

export default ProfileNameButton;
