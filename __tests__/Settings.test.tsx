import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../src/i18n/locale', () => ({
  __esModule: true,
  default: { t: (key: string) => key },
}));
const mockLogout = jest.fn();
jest.mock('../hook/useUser', () => ({
  useUser: () => ({ logout: mockLogout }),
}));
const mockApply = jest.fn(() => Promise.resolve('es-ES'));
jest.mock('../src/helpers/getLanguajes', () => {
  const actual = jest.requireActual('../src/helpers/getLanguajes');
  return { ...actual, applyLanguagePreference: () => mockApply() };
});

import store from '../redux/store';
import { setSelectedServerId, setServers } from '../redux/user';
import Settings from '../src/screens/Settings';

const renderSettings = () =>
  render(
    <Provider store={store}>
      <Settings navigation={{ goBack: jest.fn() }} />
    </Provider>,
  );

describe('Settings', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    store.dispatch(
      setServers([{ id: 't', name: 'Company · TEST', type: 'test', url: 'https://erp-test.example.com/etendo' }]),
    );
    store.dispatch(setSelectedServerId('t'));
  });

  it('shows the server in use and the device language by default', async () => {
    const { getByText, getByTestId } = renderSettings();
    expect(getByText('Company · TEST')).toBeTruthy();
    expect(getByText('erp-test.example.com/etendo')).toBeTruthy();
    await waitFor(() =>
      expect(getByTestId('language-auto').props.accessibilityState.selected).toBe(true),
    );
  });

  it('saves the chosen language and applies it', async () => {
    const { getByTestId } = renderSettings();
    await act(async () => {
      fireEvent.press(getByTestId('language-es'));
    });
    expect(await AsyncStorage.getItem('languagePreference')).toBe('es');
    expect(mockApply).toHaveBeenCalled();
    expect(store.getState().user.selectedLanguage).toBe('es-ES');
    expect(getByTestId('language-es').props.accessibilityState.selected).toBe(true);
  });

  it('"Log out and change" logs out asking for the server list', async () => {
    const { getByTestId } = renderSettings();
    await act(async () => {
      fireEvent.press(getByTestId('logout-and-change'));
    });
    expect(mockLogout).toHaveBeenCalledWith({ changeServer: true });
  });
});
