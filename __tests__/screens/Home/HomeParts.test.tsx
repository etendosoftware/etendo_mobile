import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

jest.mock('../../../src/i18n/locale', () => ({
  __esModule: true,
  default: { t: (key: string, p?: any) => (p?.name ? `${key}:${p.name}` : key) },
}));

import {
  AppList,
  HomeTopBar,
  NoApps,
  shortServerName,
  userInitial,
} from '../../../src/screens/Home/HomeParts';

const apps = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    name: `App ${i + 1}`,
    screenName: `App ${i + 1}`,
    description: i === 0 ? 'What it is for' : undefined,
  }));

describe('AppList', () => {
  it('shows cards with description for up to 3 apps', () => {
    const onOpen = jest.fn();
    const { getByTestId, queryByTestId, getByText } = render(<AppList apps={apps(3)} onOpen={onOpen} />);
    expect(getByTestId('apps-list')).toBeTruthy();
    expect(queryByTestId('apps-grid')).toBeNull();
    expect(getByText('What it is for')).toBeTruthy();
    fireEvent.press(getByTestId('app-App 2'));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ screenName: 'App 2' }));
  });

  it('shows a 2-column grid with every app for 4 or more', () => {
    const { getByTestId, getAllByRole } = render(<AppList apps={apps(5)} onOpen={jest.fn()} />);
    expect(getByTestId('apps-grid')).toBeTruthy();
    expect(getAllByRole('button')).toHaveLength(5);
  });

  it('says so when the user has no apps', () => {
    const { getByText } = render(<NoApps />);
    expect(getByText('Home:NoApps')).toBeTruthy();
  });
});

describe('HomeTopBar', () => {
  const server = { id: 's', name: 'Company · TEST', type: 'test' as const, url: 'https://t.example.com/etendo' };

  it('shows the short server name, its tag and the user initial', () => {
    const { getByText } = render(
      <HomeTopBar server={server} username="maria" onProfile={jest.fn()} onSettings={jest.fn()} onLogout={jest.fn()} />,
    );
    expect(getByText('Company')).toBeTruthy();
    expect(getByText('Server:TagTest')).toBeTruthy();
    expect(getByText('M')).toBeTruthy();
  });

  it('opens Profile, Settings and Log out from the user menu', () => {
    const onProfile = jest.fn();
    const onSettings = jest.fn();
    const onLogout = jest.fn();
    const { getByTestId } = render(
      <HomeTopBar server={server} username="maria" onProfile={onProfile} onSettings={onSettings} onLogout={onLogout} />,
    );
    fireEvent.press(getByTestId('user-menu-button'));
    fireEvent.press(getByTestId('menu-profile'));
    fireEvent.press(getByTestId('user-menu-button'));
    fireEvent.press(getByTestId('menu-settings'));
    fireEvent.press(getByTestId('user-menu-button'));
    fireEvent.press(getByTestId('menu-logout'));
    expect(onProfile).toHaveBeenCalledTimes(1);
    expect(onSettings).toHaveBeenCalledTimes(1);
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});

describe('helpers', () => {
  it('shortens the server name and gets the initial', () => {
    expect(shortServerName({ id: 'a', name: 'Company · Production', type: 'pro', url: '' })).toBe('Company');
    expect(shortServerName(undefined)).toBe('');
    expect(userInitial(' ana')).toBe('A');
    expect(userInitial(undefined)).toBe('?');
  });
});

describe('illustrationSize', () => {
  const { Image } = require('react-native');
  const { illustrationSize } = require('../../../src/screens/Home/HomeParts');
  const sized = (width: number, height: number) => {
    jest.spyOn(Image, 'resolveAssetSource').mockReturnValue({ width, height } as any);
    return 1;
  };
  afterEach(() => jest.restoreAllMocks());

  it('gives a wide banner the full width and its own height on a portrait tablet', () => {
    const size = illustrationSize(sized(1200, 337), 800, 1280);
    expect(size.width).toBe(800);
    expect(size.height).toBeCloseTo(800 * (337 / 1200));
  });

  it('keeps a tall image at 80% of a phone width', () => {
    const size = illustrationSize(sized(323, 342), 400, 900);
    expect(size.width).toBe(320);
    expect(size.height).toBeCloseTo(320 * (342 / 323));
  });

  it('never takes more than 40% of the screen height', () => {
    const size = illustrationSize(sized(323, 342), 800, 600);
    expect(size.height).toBeCloseTo(240);
    expect(size.width).toBeCloseTo(240 / (342 / 323));
  });
});
