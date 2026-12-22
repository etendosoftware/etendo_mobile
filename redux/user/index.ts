/* eslint-disable @typescript-eslint/no-unused-vars */
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { RootState } from "../store";
import { IData, ILanguage } from "../../src/interfaces";
import { References } from "../../src/constants/References";
import { Server } from "../../src/servers/types";

export interface UserState {
  data: IData;
  bindaryImg: any;
  contextPathUrl: string;
  token: string;
  user: string;
  selectedLanguage: string;
  selectedUrl: string;
  selectedEnvironmentUrl: string;
  storedLanguages: ILanguage[];
  storedEnviromentsUrl: string[];
  servers: Server[];
  selectedServerId: string | null;
  // Set by "Log out and change server": the login opens the server list.
  openServerList: boolean;
}

const initialState: UserState = {
  data: undefined,
  bindaryImg: undefined,
  contextPathUrl: References.EtendoContextPath,
  token: undefined,
  user: undefined, // username
  selectedLanguage: undefined,
  selectedEnvironmentUrl: undefined,
  selectedUrl: undefined,
  storedLanguages: [],
  storedEnviromentsUrl: [],
  servers: [],
  selectedServerId: null,
  openServerList: false
};

export const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setData: (state, action: PayloadAction<any>) => {
      state.data = action.payload;
    },
    setBindaryImg: (state, action: PayloadAction<any>) => {
      state.bindaryImg = action.payload;
    },
    setContextPathUrl: (state, action: PayloadAction<any>) => {
      state.contextPathUrl = action.payload;
    },
    setToken: (state, action: PayloadAction<any>) => {
      state.token = action.payload;
    },
    setUser: (state, action: PayloadAction<any>) => {
      state.user = action.payload;
    },
    setLanguage: (state, action: PayloadAction<any>) => {
      state.selectedLanguage = action.payload;
    },
    setSelectedEnvironmentUrl: (state, action: PayloadAction<any>) => {
      state.selectedEnvironmentUrl = action.payload;
    },
    setSelectedUrl: (state, action: PayloadAction<any>) => {
      state.selectedUrl = action.payload;
    },
    setStoredLanguages: (state, action: PayloadAction<any>) => {
      state.storedLanguages = action.payload;
    },
    setStoredEnviromentsUrl: (state, action: PayloadAction<any>) => {
      state.storedEnviromentsUrl = action.payload;
    },
    setServers: (state, action: PayloadAction<Server[]>) => {
      state.servers = action.payload;
      state.storedEnviromentsUrl = action.payload.map((s) => s.url);
    },
    setSelectedServerId: (state, action: PayloadAction<string | null>) => {
      state.selectedServerId = action.payload;
    },
    setOpenServerList: (state, action: PayloadAction<boolean>) => {
      state.openServerList = action.payload;
    }
  }
});

export const {
  setData,
  setBindaryImg,
  setContextPathUrl,
  setToken,
  setUser,
  setLanguage,
  setSelectedEnvironmentUrl,
  setSelectedUrl,
  setStoredLanguages,
  setStoredEnviromentsUrl,
  setServers,
  setSelectedServerId,
  setOpenServerList
} = userSlice.actions;

export const selectContextPathUrl = (state: RootState) =>
  state.user.contextPathUrl;
export const selectData = (state: RootState) => state.user.data;
export const selectBindaryImg = (state: RootState) => state.user.bindaryImg;
export const selectUser = (state: RootState) => state.user.user;
export const selectToken = (state: RootState) => state.user.token;
export const selectSelectedEnvironmentUrl = (state: RootState) =>
  state.user.selectedEnvironmentUrl;
export const selectSelectedUrl = (state: RootState) => state.user.selectedUrl;
export const selectSelectedLanguage = (state: RootState) =>
  state.user.selectedLanguage;
export const selectStoredEnviromentsUrl = (state: RootState) =>
  state.user.storedEnviromentsUrl;
export const selectStoredLanguages = (state: RootState) =>
  state.user.storedLanguages;
export const selectServers = (state: RootState): Server[] =>
  state.user.servers || [];
export const selectSelectedServerId = (state: RootState) =>
  state.user.selectedServerId;
export const selectSelectedServer = (state: RootState): Server | undefined =>
  (state.user.servers || []).find((s) => s.id === state.user.selectedServerId);
export const selectOpenServerList = (state: RootState) =>
  !!state.user.openServerList;

export default userSlice.reducer;
