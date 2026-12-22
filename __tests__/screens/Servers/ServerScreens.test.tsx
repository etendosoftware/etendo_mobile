import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';

jest.mock('react-native-keyboard-aware-scroll-view', () => {
  const { View } = require('react-native');
  return { KeyboardAwareScrollView: View };
});
jest.mock('../../../src/i18n/locale', () => ({
  __esModule: true,
  default: { t: (key: string) => key },
}));
jest.mock('etendo-ui-library/dist-native/components/alert/AlertManager', () => ({
  show: jest.fn(),
}));
const mockServers = [
  { id: 'p', name: 'Company · Production', type: 'pro', url: 'https://erp.example.com/etendo' },
  { id: 't', name: 'Company · TEST', type: 'test', url: 'https://erp-test.example.com/etendo' },
];
const mockUpdate = jest.fn();
const mockRemove = jest.fn();
const mockAdd = jest.fn();
const mockConnect = jest.fn();
const mockCheck = jest.fn();
jest.mock('../../../hook/useServers', () => ({
  useServers: () => ({
    servers: mockServers,
    update: mockUpdate,
    remove: mockRemove,
    add: mockAdd,
    connect: mockConnect,
    checkNewAddress: mockCheck,
  }),
}));

import ServerForm from '../../../src/screens/Servers/ServerForm';
import ServerType from '../../../src/screens/Servers/ServerType';

const navigation = { navigate: jest.fn(), goBack: jest.fn() };

describe('ServerForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCheck.mockImplementation(async (_id: string, address: string) => ({
      status: 'unchanged',
      url: `https://${address}`,
    }));
  });

  it('adds a server with only its address', async () => {
    mockConnect.mockResolvedValue({ status: 'added', server: mockServers[0] });
    const { getByTestId, queryByTestId } = render(<ServerForm navigation={navigation} route={{ params: {} }} />);
    expect(queryByTestId('server-name-input')).toBeNull();
    fireEvent.changeText(getByTestId('address-input'), 'erp.example.com');
    await act(async () => {
      fireEvent.press(getByTestId('form-submit'));
    });
    expect(mockConnect).toHaveBeenCalledWith('erp.example.com');
    expect(navigation.navigate).toHaveBeenCalledWith('Login');
  });

  it('shows why the server could not be added', async () => {
    mockConnect.mockResolvedValue({ status: 'unreachable' });
    const { getByTestId, findByText } = render(<ServerForm navigation={navigation} route={{ params: {} }} />);
    await act(async () => {
      fireEvent.press(getByTestId('form-submit'));
    });
    expect(await findByText('Server:Unreachable')).toBeTruthy();
  });

  it('edits name and type and goes back to the list', async () => {
    const { getByTestId } = render(
      <ServerForm navigation={navigation} route={{ params: { serverId: 'p' } }} />,
    );
    expect(getByTestId('address-input').props.value).toBe('erp.example.com/etendo');
    fireEvent.changeText(getByTestId('server-name-input'), 'Main');
    fireEvent.press(getByTestId('type-test'));
    await act(async () => {
      fireEvent.press(getByTestId('form-submit'));
    });
    expect(mockCheck).toHaveBeenCalledWith('p', 'erp.example.com/etendo');
    expect(mockUpdate).toHaveBeenCalledWith('p', {
      name: 'Main',
      type: 'test',
      url: 'https://erp.example.com/etendo',
    });
    expect(navigation.navigate).toHaveBeenCalledWith('Login', { openServers: true });
  });

  it('saves a new address only when the server answers', async () => {
    mockCheck.mockResolvedValueOnce({ status: 'unreachable' });
    const { getByTestId, findByText } = render(
      <ServerForm navigation={navigation} route={{ params: { serverId: 'p' } }} />,
    );
    fireEvent.changeText(getByTestId('address-input'), 'http://10.0.2.2:8080');
    await act(async () => {
      fireEvent.press(getByTestId('form-submit'));
    });
    expect(await findByText('Server:Unreachable')).toBeTruthy();
    expect(mockUpdate).not.toHaveBeenCalled();

    mockCheck.mockResolvedValueOnce({ status: 'ok', url: 'http://10.0.2.2:8080/etendo' });
    await act(async () => {
      fireEvent.press(getByTestId('form-submit'));
    });
    expect(mockUpdate).toHaveBeenCalledWith('p', expect.objectContaining({ url: 'http://10.0.2.2:8080/etendo' }));
  });

  it('asks before deleting and can be cancelled', async () => {
    mockRemove.mockResolvedValue([mockServers[1]]);
    const { getByTestId, getByText, queryByTestId } = render(
      <ServerForm navigation={navigation} route={{ params: { serverId: 'p' } }} />,
    );
    fireEvent.press(getByTestId('delete-button'));
    expect(getByTestId('delete-confirm')).toBeTruthy();
    fireEvent.press(getByText('Server:Cancel'));
    expect(queryByTestId('delete-confirm')).toBeNull();
    expect(mockRemove).not.toHaveBeenCalled();

    fireEvent.press(getByTestId('delete-button'));
    await act(async () => {
      fireEvent.press(getByTestId('delete-confirm-button'));
    });
    expect(mockRemove).toHaveBeenCalledWith('p');
    expect(navigation.navigate).toHaveBeenCalledWith('Login', { openServers: true });
  });

  it('goes to the first-run screen after deleting the last server', async () => {
    mockRemove.mockResolvedValue([]);
    const { getByTestId } = render(<ServerForm navigation={navigation} route={{ params: { serverId: 'p' } }} />);
    fireEvent.press(getByTestId('delete-button'));
    await act(async () => {
      fireEvent.press(getByTestId('delete-confirm-button'));
    });
    expect(navigation.navigate).toHaveBeenCalledWith('Login');
  });
});

describe('ServerType', () => {
  beforeEach(() => jest.clearAllMocks());
  const route = { params: { url: 'https://x.example.com/etendo', name: 'x.example.com' } };

  it('has no type preselected and Save disabled until one is chosen', async () => {
    const { getByTestId } = render(<ServerType navigation={navigation} route={route} />);
    expect(getByTestId('type-option-pro').props.accessibilityState.selected).toBe(false);
    expect(getByTestId('type-save').props.accessibilityState.disabled).toBe(true);
    await act(async () => {
      fireEvent.press(getByTestId('type-save'));
    });
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it('saves the server with the chosen type and name', async () => {
    mockAdd.mockResolvedValue({ name: 'X test' });
    const { getByTestId } = render(<ServerType navigation={navigation} route={route} />);
    fireEvent.press(getByTestId('type-option-test'));
    fireEvent.changeText(getByTestId('server-name-input'), 'X test');
    await act(async () => {
      fireEvent.press(getByTestId('type-save'));
    });
    expect(mockAdd).toHaveBeenCalledWith({ url: 'https://x.example.com/etendo', name: 'X test', type: 'test' });
    expect(navigation.navigate).toHaveBeenCalledWith('Login');
  });
});
