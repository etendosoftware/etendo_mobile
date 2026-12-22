import { OBRest, Restrictions } from "etrest";
import { useAppDispatch, useAppSelector } from "../redux";
import {
  selectSelectedLanguage,
  selectToken,
  selectUser,
  setBindaryImg,
  setData,
  setLanguage,
  setOpenServerList,
  setStoredLanguages,
  setToken,
  setUser
} from "../redux/user";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { IData } from "../src/interfaces";
import { useWindow } from "./useWindow";
import {
  selectIsDemo,
  setAppData,
  setIsDemo,
  setIsDeveloperMode,
  setIsSubapp,
  setMenuItems
} from "../redux/window";
import {
  applyLanguagePreference,
  getSupportedLanguages,
  languageDefault
} from "../src/helpers/getLanguajes";
import { eraseItems } from "../src/utils/KeyStorage";
import { loadServersIntoStore, removeDemoServer } from "./useServers";
import { References } from "../src/constants/References";
import DefaultPreference from 'react-native-default-preference';

// Last user name typed in the login, kept after logout so it is remembered.
export const LAST_USERNAME_KEY = "lastUsername";

export const useUser = () => {
  const dispatch = useAppDispatch();
  const { loadWindows } = useWindow();
  const selectedLanguage = useAppSelector(selectSelectedLanguage);
  const token = useAppSelector(selectToken);
  const user = useAppSelector(selectUser);
  const isDemo = useAppSelector(selectIsDemo);

  // Important: this method is called in App.tsx,
  // all that is setted here is available in the whole app (redux)
  const atAppInit = async () => {
    // Servers first: the rest reads the selected server from storage
    await loadServersIntoStore(dispatch);
    // Async storage
    const currentToken = await AsyncStorage.getItem("token");
    const dataUser = JSON.parse(await AsyncStorage.getItem("dataUser"));
    const IsDemoTry = await AsyncStorage.getItem("isDemoTry");
    const IsDeveloperMode = await AsyncStorage.getItem("isDeveloperMode");
    const appData = await AsyncStorage.getItem("appData");
    const menuItems = await AsyncStorage.getItem("menuItems");
    // Set redux
    dispatch(setToken(currentToken));
    dispatch(setData(dataUser ? dataUser : null));
    dispatch(
      setIsDeveloperMode(IsDeveloperMode ? JSON.parse(IsDeveloperMode) : false)
    );
    dispatch(setMenuItems(JSON.parse(menuItems)));
    dispatch(setAppData(JSON.parse(appData)));
    currentToken && (await reloadUserData(currentToken, dataUser?.username));
    dispatch(setStoredLanguages(getSupportedLanguages()));
    if (IsDemoTry === References.YES) {
      dispatch(setIsDemo(true));
    }
    // Other actions
    dispatch(setLanguage(await applyLanguagePreference()));
  };

  const login = async (user, pass) => {
    try {
      await OBRest.loginWithUserAndPassword(user, pass);
    } catch (error) {
      throw new Error(error.message);
    }
    const token = OBRest.getInstance()
      .getAxios()
      .defaults.headers.Authorization.replace("Bearer ", "");
    await reloadUserData(null, user);
    dispatch(setToken(token));
    dispatch(setUser(user));
    await AsyncStorage.setItem("token", token);
    await AsyncStorage.setItem("user", user);
    await AsyncStorage.setItem(LAST_USERNAME_KEY, user);
    await loadWindows(token);
    // The language is the user's choice (Settings), not the server's
    dispatch(setLanguage(await applyLanguagePreference()));
  };

  const reloadUserData = async (storedToken?: string, username?: string) => {
    if (storedToken) {
      dispatch(setToken(storedToken));
      try {
        const selectedUrlStored = await AsyncStorage.getItem("selectedUrl");
        OBRest.init(new URL(selectedUrlStored), storedToken);
        OBRest.loginWithToken(storedToken);
        await loadWindows(storedToken);
      } catch (ignored) {}
    }

    let context = OBRest.getInstance().getOBContext();
    const dataUser = {
      username: username ? username : user,
      userId: context?.getUserId(),
      defaultRoleId: context?.getRoleId(),
      defaultWarehouseId: context?.getWarehouseId(),
      roleId: context?.getRoleId(),
      warehouseId: context?.getWarehouseId(),
      organization: context?.getOrganizationId(),
      client: context?.getClientId()
    };

    dispatch(setData(dataUser));
    await AsyncStorage.setItem("dataUser", JSON.stringify(dataUser));
  };

  const saveToken = async (tokenP?, userP?) => {
    await AsyncStorage.setItem("token", tokenP ? tokenP : token);
    await AsyncStorage.setItem("user", userP ? userP : user);
  };

  // Loaders
  const loadLanguage = () => {
    return selectedLanguage;
  };

  const setCurrentLanguage = (value: string) => {
    dispatch(setLanguage(value));
  };

  // Ends the session. The language, the servers and the last user name are
  // kept. With changeServer, the login opens the server list.
  const logout = async (options?: { changeServer?: boolean }) => {
    await AsyncStorage.removeItem("token");
    await AsyncStorage.removeItem("user");
    await AsyncStorage.removeItem("data");
    await AsyncStorage.removeItem("dataUser");
    await AsyncStorage.removeItem("isDeveloperMode");
    await AsyncStorage.removeItem("menuItems");
    await AsyncStorage.removeItem("appData");
    await DefaultPreference.set('token', null);
    await DefaultPreference.set('urlToFetchSubApps', null);

    if (isDemo) {
      await AsyncStorage.removeItem("isDemoTry");
      dispatch(setIsDemo(false));
      await removeDemoServer(dispatch);
    }

    dispatch(setIsDeveloperMode(false));
    dispatch(setIsSubapp(false));
    dispatch(setMenuItems([]));
    dispatch(setToken(null));
    dispatch(setUser(null));
    dispatch(setData(null));
    dispatch(setBindaryImg(undefined));
    dispatch(setOpenServerList(!!options?.changeServer));
    OBRest.init(new URL("#"), null);
    await eraseItems();
    await languageDefault();
    await atAppInit();
  };

  const getImageProfile = async (data: IData) => {
    try {
      const imageIdCriteria = OBRest.getInstance().createCriteria("ADUser");
      imageIdCriteria.add(Restrictions.equals("id", data.userId));
      const user: any = await imageIdCriteria.uniqueResult();
      const imageCriteria = OBRest.getInstance().createCriteria("ADImage");
      imageCriteria.add(Restrictions.equals("id", user.image));
      const imageList: any[] = await imageCriteria.list();
      if (imageList.length && imageList[0]?.bindaryData) {
        dispatch(setBindaryImg(imageList[0].bindaryData));
      }
    } catch (error) {}
  };

  return {
    login,
    reloadUserData,
    saveToken,
    loadLanguage,
    setCurrentLanguage,
    atAppInit,
    logout,
    getImageProfile
  };
};
