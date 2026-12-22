import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { show } from 'etendo-ui-library/dist-native/components/alert/AlertManager';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-keyboard-aware-scroll-view', () => {
  const { View } = require('react-native');
  return { KeyboardAwareScrollView: View };
});
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (fn: any) => {
    const React = require('react');
    React.useEffect(fn, [fn]);
  },
}));
jest.mock('../../../src/i18n/locale', () => ({
  __esModule: true,
  default: { t: (key: string) => key },
}));
jest.mock('etendo-ui-library/dist-native/components/alert/AlertManager', () => ({
  show: jest.fn(),
}));
jest.mock('etrest', () => ({
  OBRest: {
    init: jest.fn(),
    getInstance: jest.fn(() => ({
      getAxios: () => ({ defaults: {} }),
      getOBContext: () => ({ getUserId: () => 'U1' }),
    })),
  },
}));
jest.mock('../../../src/ob-api/objects', () => ({
  Version: { getVersion: jest.fn().mockResolvedValue({ data: [{ coreVersion: '25.1.0' }] }) },
}));
const mockInternet = jest.fn(() => Promise.resolve(true));
jest.mock('../../../src/utils', () => ({
  internetIsAvailable: () => mockInternet(),
}));
const mockLogin = jest.fn();
const mockGetImageProfile = jest.fn();
jest.mock('../../../hook/useUser', () => ({
  LAST_USERNAME_KEY: 'lastUsername',
  useUser: () => ({ login: mockLogin, getImageProfile: mockGetImageProfile }),
}));
const mockConnect = jest.fn();
const mockSelect = jest.fn();
const mockAddDemo = jest.fn();
let mockServers: any[] = [];
let mockSelected: any;
jest.mock('../../../hook/useServers', () => ({
  useServers: () => ({
    servers: mockServers,
    selected: mockSelected,
    select: mockSelect,
    connect: mockConnect,
  }),
  addDemoServer: (...args: any[]) => mockAddDemo(...args),
}));

import store from '../../../redux/store';
import { setOpenServerList } from '../../../redux/user';
import Login, { loginErrorKey, versionCompare } from '../../../src/screens/Login';

const PRO = { id: 'p', name: 'Company · Production', type: 'pro', url: 'https://erp.example.com/etendo' };
const TEST = { id: 't', name: 'Company · TEST', type: 'test', url: 'https://erp-test.example.com/etendo' };

const navigation = { navigate: jest.fn(), setParams: jest.fn() };
const renderLogin = (route: any = {}) =>
  render(
    <Provider store={store}>
      <Login navigation={navigation} route={route} />
    </Provider>,
  );

describe('Login', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    mockServers = [PRO, TEST];
    mockSelected = PRO;
    mockInternet.mockResolvedValue(true);
    mockLogin.mockResolvedValue(undefined);
  });

  describe('first run, no servers', () => {
    beforeEach(() => {
      mockServers = [];
      mockSelected = undefined;
    });

    it('asks only for the address, with the demo available', () => {
      const { getByText, getByTestId, queryByTestId } = renderLogin();
      expect(getByText('Server:ConnectTitle')).toBeTruthy();
      expect(getByTestId('demo-button')).toBeTruthy();
      expect(queryByTestId('login-button')).toBeNull();
      const input = getByTestId('address-input');
      expect(input.props.keyboardType).toBe('url');
      expect(input.props.autoCapitalize).toBe('none');
      expect(input.props.autoCorrect).toBe(false);
    });

    it('shows the error under the field when the address is empty', async () => {
      mockConnect.mockResolvedValue({ status: 'empty' });
      const { getByTestId, findByText } = renderLogin();
      fireEvent.press(getByTestId('connect-button'));
      expect(await findByText('Server:AddressEmpty')).toBeTruthy();
    });

    it('Enter on the address connects and goes to the type screen when needed', async () => {
      mockConnect.mockResolvedValue({ status: 'needsType', url: 'https://x.example.com/etendo', name: 'x.example.com' });
      const { getByTestId } = renderLogin();
      fireEvent.changeText(getByTestId('address-input'), 'x.example.com');
      await act(async () => {
        fireEvent(getByTestId('address-input'), 'submitEditing');
      });
      expect(mockConnect).toHaveBeenCalledWith('x.example.com');
      expect(navigation.navigate).toHaveBeenCalledWith('ServerType', {
        url: 'https://x.example.com/etendo',
        name: 'x.example.com',
      });
    });

    it('starts the demo', async () => {
      const { getByTestId } = renderLogin();
      await act(async () => {
        fireEvent.press(getByTestId('demo-button'));
      });
      expect(mockAddDemo).toHaveBeenCalled();
      expect(mockLogin).toHaveBeenCalledWith('admin', 'admin');
      expect(store.getState().window.isDemo).toBe(true);
    });
  });

  describe('with servers', () => {
    it('shows the selected server and no TEST warning on production', () => {
      const { getByText, queryByTestId } = renderLogin();
      expect(getByText('Company · Production')).toBeTruthy();
      expect(getByText('Server:TagPro')).toBeTruthy();
      expect(queryByTestId('test-banner')).toBeNull();
    });

    it('warns when the server is TEST', () => {
      mockSelected = TEST;
      const { getByTestId } = renderLogin();
      expect(getByTestId('test-banner')).toBeTruthy();
    });

    it('remembers the last user', async () => {
      await AsyncStorage.setItem('lastUsername', 'jdoe');
      const { getByTestId } = renderLogin();
      await waitFor(() => expect(getByTestId('username-input').props.value).toBe('jdoe'));
    });

    it('changes server in two taps', async () => {
      const { getByTestId } = renderLogin();
      fireEvent.press(getByTestId('server-chip'));
      await act(async () => {
        fireEvent.press(getByTestId('server-row-t'));
      });
      expect(mockSelect).toHaveBeenCalledWith('t');
    });

    it('opens the server form to edit or add', () => {
      const { getByTestId } = renderLogin();
      fireEvent.press(getByTestId('server-chip'));
      fireEvent.press(getByTestId('server-edit-p'));
      expect(navigation.navigate).toHaveBeenCalledWith('ServerForm', { serverId: 'p' });
      fireEvent.press(getByTestId('server-chip'));
      fireEvent.press(getByTestId('server-add'));
      expect(navigation.navigate).toHaveBeenCalledWith('ServerForm', {});
    });

    it('opens the server list after "log out and change"', () => {
      store.dispatch(setOpenServerList(true));
      const { getByTestId } = renderLogin();
      expect(getByTestId('server-sheet')).toBeTruthy();
      expect(store.getState().user.openServerList).toBe(false);
    });

    it('logs in with the typed credentials; Next goes to the password', async () => {
      const { getByTestId } = renderLogin();
      fireEvent.changeText(getByTestId('username-input'), ' admin ');
      expect(getByTestId('username-input').props.returnKeyType).toBe('next');
      fireEvent.changeText(getByTestId('password-input'), 'secret');
      await act(async () => {
        fireEvent(getByTestId('password-input'), 'submitEditing');
      });
      expect(mockLogin).toHaveBeenCalledWith('admin', 'secret');
      expect(mockGetImageProfile).toHaveBeenCalledWith({ userId: 'U1' });
    });

    it('tells wrong credentials apart from network errors', async () => {
      mockLogin.mockRejectedValueOnce(new Error('Invalid user name or password'));
      const { getByTestId } = renderLogin();
      await act(async () => {
        fireEvent.press(getByTestId('login-button'));
      });
      expect(show).toHaveBeenCalledWith('ErrorUserPassword', 'error');

      mockLogin.mockRejectedValueOnce(new Error('timeout of 20000ms exceeded'));
      await act(async () => {
        fireEvent.press(getByTestId('login-button'));
      });
      expect(show).toHaveBeenCalledWith('LoginScreen:NetworkError', 'error');
    });

    it('does not try to log in without internet', async () => {
      mockInternet.mockResolvedValue(false);
      const { getByTestId } = renderLogin();
      await act(async () => {
        fireEvent.press(getByTestId('login-button'));
      });
      expect(mockLogin).not.toHaveBeenCalled();
      expect(show).toHaveBeenCalledWith('NoInternetConnection', 'error');
    });
  });
});

describe('login helpers', () => {
  it('compares versions', () => {
    expect(versionCompare('3.0.202201', '25.1.0')).toBe(-1);
    expect(versionCompare('3.0.2', '3.0.2')).toBe(0);
    expect(versionCompare('3.1', '3.0.9')).toBe(1);
  });

  it('maps login errors to messages', () => {
    expect(loginErrorKey(new Error('Network Error'))).toBe('LoginScreen:NetworkError');
    expect(loginErrorKey(new Error('OBRest instance not initialized'))).toBe('LoginScreen:URLNotFound');
    expect(loginErrorKey('whatever')).toBe('ErrorUserPassword');
  });
});
