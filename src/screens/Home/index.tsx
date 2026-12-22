import React, { useEffect, useRef } from "react";
import { Image, View, Text, ScrollView, Platform, Linking, AppState, StyleSheet, useWindowDimensions } from "react-native";
import locale from "../../i18n/locale";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Etendo } from "../../helpers/Etendo";
import { INavigation } from "../../interfaces";
import { isTablet } from "../../../hook/isTablet";
import { isTabletSmall } from "../../helpers/IsTablet";
import LoadingHome from "../../components/LoadingHome";
import {
  selectBindaryImg,
  selectData,
  selectSelectedServer,
  selectSelectedLanguage,
  selectSelectedUrl,
  selectToken,
  setContextPathUrl,
  setSelectedEnvironmentUrl
} from "../../../redux/user";
import { useAppDispatch, useAppSelector } from "../../../redux";
import {
  selectLoading,
  selectMenuItems,
  setIsSubapp,
} from "../../../redux/window";
import { OBRest } from "etrest";
import { formatEnvironmentUrl } from "../../ob-api/ob";
import { getContextPath } from "../../utils";
import { References } from "../../constants/References";
import DefaultPreference from "react-native-default-preference";
import { setSharedFiles } from "../../../redux/shared-files-reducer";
import { homeInnerNavRef } from "../../navigation/navigationRef";
import { useUser } from "../../../hook/useUser";
import { C } from "../../components/server/theme";
import { AppList, HomeApp, HomeTopBar, NoApps, illustrationSize } from "./HomeParts";

// Local Assets
const etendoBoyImg = require("../../../assets/etendo-bk-tablet.png");
const etendoBoyImgSmall = require("../../../assets/etendo-bk-tablet-small.png");
const etendoBoyMobile = require("../../../assets/etendo-bk-mobile.png");

// App Group Identifiers
const AppGroupIdentifierIos = "group.com.etendoapploader.ios";
const AppGroupIdentifierAndroid = "group.com.etendoapploader.android";

interface Props {
  navigation: INavigation;
  appMinCoreVersion: string;
  coreVersion: string;
}

const HomeComponent = (props: Props) => {
  const data = useAppSelector(selectData);
  const loading = useAppSelector(selectLoading);
  const menuItems = useAppSelector(selectMenuItems);
  const token = useAppSelector(selectToken);
  const server = useAppSelector(selectSelectedServer);
  const bindaryImg = useAppSelector(selectBindaryImg);
  const { logout } = useUser();
  const selectedUrl = useAppSelector(selectSelectedUrl);
  const dispatch = useAppDispatch();

  // On mount, set the AppGroup identifier based on the platform
  useEffect(() => {
    if (Platform.OS === "ios") {
      DefaultPreference.setName(AppGroupIdentifierIos);
    } else {
      DefaultPreference.setName(AppGroupIdentifierAndroid);
    }
    saveTokenAndURL(token, selectedUrl);
  }, []);

  // Initialize OBRest with token and URL (if available)
  useEffect(() => {
    const initializeOBRest = () => {
      const url = selectedUrl ? new URL(selectedUrl) : new URL(References.DemoUrl);
      OBRest.init(url, token);
      OBRest.loginWithToken(token);
    };

    if (token) {
      initializeOBRest();
    }
  }, [selectedUrl, token]);

  // Save token and URL to DefaultPreference whenever they change
  const saveTokenAndURL = async (tokenValue: string, urlValue: string) => {
    try {
      await DefaultPreference.set("token", tokenValue);
      await DefaultPreference.set("urlToFetchSubApps", urlValue);
    } catch (error) {
      console.error("Error saving token/URL:", error);
    }
  };

  // Utility to add 'file://' prefix if missing
  const addFilePrefixIfNeeded = (path: string) => {
    return path.startsWith("file://") ? path : `file://${path}`;
  };

  const loadSharedFileData = async () => {
    try {
      const filesJson = await DefaultPreference.get("sharedFiles");
      const selectedSubApplication = await DefaultPreference.get("selectedSubApplication");

      if (filesJson) {
        const filesArray = JSON.parse(filesJson);
        const adjustedFiles = filesArray.map(file => ({
          filePath: addFilePrefixIfNeeded(file.path),
          fileName: file.name,
          fileMimeType: file.mimeType
        }));

        dispatch(setSharedFiles(adjustedFiles));

        if (selectedSubApplication) {
          props.navigation.navigate(selectedSubApplication);
        }

        await clearSharedFileData();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const clearSharedFileData = async () => {
    await DefaultPreference.set("sharedFiles", "");
  };

  // On mount, load shared file and listen for deep links
  useEffect(() => {
    // Initial load
    loadSharedFileData();

    // Handle deep links
    const handleOpenURL = () => {
      loadSharedFileData();
    };
    Linking.addEventListener("url", handleOpenURL);

    // Check if app was launched with a link
    Linking.getInitialURL().then((url) => {
      if (url) {
        loadSharedFileData();
      }
    });
  }, []);

  // Listen to AppState changes
  useEffect(() => {
    const subscription = AppState.addEventListener("change", async (nextState) => {
      if (nextState === "active") {
        loadSharedFileData();
      } else {
        await clearSharedFileData();
      }
    });

    loadSharedFileData();

    return () => {
      subscription.remove();
    };
  }, []);

  // Apps in the order the app sorted them (useWindow), with the screen name
  // HomeStack registered for each one.
  const apps: HomeApp[] = (menuItems || []).map((item: any) => ({
    name: item.name,
    screenName: item.name,
    description: item.description || undefined,
  }));

  const openApp = (app: HomeApp) => {
    dispatch(setIsSubapp(true));
    props.navigation.navigate(app.screenName);
  };

  // With a single app, go straight into it (once per visit to the home)
  const autoOpened = useRef(false);
  const onlyAppScreen = apps.length === 1 ? apps[0].screenName : null;
  useEffect(() => {
    if (!autoOpened.current && !loading && onlyAppScreen) {
      autoOpened.current = true;
      dispatch(setIsSubapp(true));
      props.navigation.navigate(onlyAppScreen);
    }
  }, [loading, onlyAppScreen, dispatch, props.navigation]);

  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const getIllustration = () => {
    if (isTablet()) {
      return isTabletSmall() ? etendoBoyImgSmall : etendoBoyImg;
    }
    return etendoBoyMobile;
  };
  const illustration = getIllustration();
  const illustrationStyle = illustrationSize(illustration, screenWidth, screenHeight);

  useEffect(() => {
    const rehydrateContextPath = async () => {
      try {
        const storedContextPath = await AsyncStorage.getItem('contextPathUrl');
        if (storedContextPath) {
          dispatch(setContextPathUrl(storedContextPath));
        } else if (selectedUrl) {
          const hostUrl = formatEnvironmentUrl(selectedUrl);
          const extractedPath = getContextPath(selectedUrl);
          dispatch(setSelectedEnvironmentUrl(hostUrl));
          dispatch(setContextPathUrl(extractedPath));
          await AsyncStorage.setItem('contextPathUrl', extractedPath);
        }
      } catch (error) {
        console.error('Error loading contextPathUrl from AsyncStorage', error);
      }
    };

    rehydrateContextPath();
  }, [dispatch, selectedUrl]);

  const homeContent = () => {
    if (loading) {
      return <LoadingHome />;
    }
    return apps.length ? <AppList apps={apps} onOpen={openApp} /> : <NoApps />;
  };

  return (
    <View style={homeStyles.container}>
      <HomeTopBar
        server={server}
        username={data?.username}
        profileImage={bindaryImg}
        onProfile={() => props.navigation.navigate("Profile")}
        onSettings={() => props.navigation.navigate("Settings")}
        onLogout={() => logout()}
      />
      {apps.length <= 2 ? (
        <Image
          style={[homeStyles.illustration, illustrationStyle]}
          source={illustration}
          resizeMode="contain"
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ) : null}
      <ScrollView contentContainerStyle={homeStyles.body}>
        <Text style={homeStyles.hello}>{locale.t("Home:Hello")}</Text>
        <Text style={homeStyles.name}>{data?.username ? `${data.username}!` : ""}</Text>
        {homeContent()}
      </ScrollView>
    </View>
  );
};

// Widest the greeting and app cards get, so they do not stretch on tablets.
const CONTENT_MAX_WIDTH = 760;

const homeStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.page },
  body: {
    paddingHorizontal: 14,
    paddingVertical: 20,
    flexGrow: 1,
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
  },
  hello: { fontSize: 21, color: C.text, marginHorizontal: 4 },
  name: { fontSize: 32, fontWeight: "700", color: C.text, marginHorizontal: 4, marginBottom: 18 },
  illustration: {
    position: "absolute",
    right: 0,
    bottom: 0,
  },
});

const Home = (props: any) => {
  const navigation = useNavigation();
  const selectedLanguage = useAppSelector(selectSelectedLanguage);
  Etendo.globalNav = navigation;
  homeInnerNavRef.current = navigation;
  // Force to re-render when language changes at login
  useEffect(() => { }, [locale, selectedLanguage]);

  return <HomeComponent {...props} />;
};
export default Home;
