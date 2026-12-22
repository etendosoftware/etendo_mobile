import React, { useEffect, useState } from 'react';
import { StatusBar, View, Linking } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  StackNavigationProp,
  createStackNavigator,
} from '@react-navigation/stack';
import { useFocusEffect } from '@react-navigation/native';
import { PRIMARY_100 } from '../../styles/colors';
import locale from '../../i18n/locale';
import Home from '../../screens/Home';
import Settings from '../../screens/Settings';
import Profile from '../../screens/Profile';
import MainScreen from '../../components/MainScreen';
import styles from './style';
import { useAppDispatch, useAppSelector } from '../../../redux';
import { useUser } from '../../../hook/useUser';
import { selectMenuItems, setIsSubapp } from '../../../redux/window';
import {
  changeLanguage,
  languageCurrentInitialize,
} from '../../helpers/getLanguajes';
import { generateUniqueId } from '../../utils';

type RootStackParamList = {
  Home: any;
  Settings: any;
  Profile: any;
  MainScreen: any;
};

type HomeStackProps = {
  navigation: StackNavigationProp<RootStackParamList, 'Home'>;
};

const Stack = createStackNavigator<RootStackParamList>();

// Screens after login: the home (with its own top bar), Profile, Settings and
// one screen per sub-app the user can open.
const HomeStack: React.FC<HomeStackProps> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const menuItems = useAppSelector(selectMenuItems);
  const dispatch = useAppDispatch();
  const { setCurrentLanguage } = useUser();

  const [subApps, setSubApps] = useState([]);
  const [selectedSubApp, setSelectedSubApp] = useState<any>(null);

  useFocusEffect(() => {
    if (languageCurrentInitialize.get()) {
      const getLanguageLocal = async () => {
        await changeLanguage(languageCurrentInitialize.get(), setCurrentLanguage);
      };
      locale.initTranslation();

      getLanguageLocal();
    }
  });

  useEffect(() => {
    if (menuItems) {
      setSubApps(
        menuItems.map(item => {
          const uniqueId = generateUniqueId(item.name);
          return {
            ...item,
            label: item.name,
            route: uniqueId,
            screenName: item.name,
            uniqueId,
          };
        }),
      );
      dispatch(setIsSubapp(false));
    }
  }, [menuItems, dispatch]);

  // Secondary effect to handle deep linking
  useEffect(() => {
    const handleUrl = (event) => {
      const url = event.url;
      const queryString = url.split('?')[1];

      const params = {};
      if (queryString) {
        const queryParts = queryString.split('&');
        queryParts.forEach(part => {
          const [key, value] = part.split('=');
          params[decodeURIComponent(key)] = decodeURIComponent(value || '');
        });
      }

      const subApplication = params['subApplication'];
      const subAppPath = params['path'];

      if (subApplication && subAppPath) {
        setSelectedSubApp({ name: subApplication, path: subAppPath });
      }
    };

    Linking.addEventListener('url', handleUrl);

    Linking.getInitialURL().then((url) => {
      if (url) {
        handleUrl({ url });
      }
    });
  }, []);

  // Navigate to the selected subApp
  useEffect(() => {
    if (selectedSubApp && subApps.length > 0) {
      const targetSubApp = subApps.find(
        subApp => subApp.name === selectedSubApp.name
      );
      if (targetSubApp) {
        navigation.navigate(targetSubApp.screenName, {
          path: selectedSubApp.path,
        });
      }
    }
  }, [selectedSubApp, subApps, navigation]);

  return (
    <>
      <View style={[styles.containerBackground, { height: insets.top }]} />
      <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
        <StatusBar barStyle="light-content" backgroundColor={PRIMARY_100} translucent />
        <Stack.Navigator
          initialRouteName={'Home'}
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name={'Home'} component={Home} />
          <Stack.Screen name={'Settings'} component={Settings} />
          <Stack.Screen name={'Profile'} component={Profile} />
          <Stack.Screen name={'MainScreen'} component={MainScreen} />
          {subApps && subApps.length ? (
            subApps?.map((subApp: any) => {
              const params = { ...subApp };
              if (params.component) {
                delete params.component;
              }
              return (
                <Stack.Screen
                  key={'drawerItems' + subApp.uniqueId}
                  name={subApp.screenName as any}
                  component={subApp.component ? subApp.component : MainScreen}
                  initialParams={params}
                />
              );
            })
          ) : (
            <></>
          )}
        </Stack.Navigator>
      </SafeAreaView>
    </>
  );
};

export default HomeStack;
