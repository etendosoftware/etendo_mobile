import { useRef, useState } from 'react';
import { show } from 'etendo-ui-library/dist-native/components/alert/AlertManager';
import locale from '../src/i18n/locale';
import { ConnectResult, useServers } from './useServers';

export const ADDRESS_ERROR_KEYS: Record<string, string> = {
  empty: 'Server:AddressEmpty',
  invalid: 'Server:AddressInvalid',
  httpsRequired: 'Server:HttpsRequired',
  offline: 'NoInternetConnection',
  unreachable: 'Server:Unreachable',
  notEtendo: 'Server:NotEtendo',
  inUse: 'Server:AddressInUse',
};

/**
 * State and action behind every "Connect" button: the address typed,
 * the error under the field and a busy flag that blocks double taps.
 * `onDone` runs when the server is saved and selected; `onNeedsType` when the
 * server does not report its type and the user must choose it.
 */
export const useConnectServer = ({
  onDone,
  onNeedsType,
}: {
  onDone: () => void;
  onNeedsType: (url: string, name: string) => void;
}) => {
  const { connect } = useServers();
  const [address, setAddressState] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const busy = useRef(false);

  const setAddress = (value: string) => {
    setAddressState(value);
    if (error) {
      setError(null);
    }
  };

  const submit = async (): Promise<ConnectResult | undefined> => {
    if (busy.current) {
      return undefined;
    }
    busy.current = true;
    setConnecting(true);
    try {
      const result = await connect(address);
      switch (result.status) {
        case 'existing':
          show(locale.t('Server:AlreadySaved'), 'success');
          onDone();
          break;
        case 'added':
          show(`${locale.t('Server:Added')}: ${result.server.name}`, 'success');
          onDone();
          break;
        case 'needsType':
          onNeedsType(result.url, result.name);
          break;
        default:
          setError(locale.t(ADDRESS_ERROR_KEYS[result.status]));
      }
      return result;
    } finally {
      busy.current = false;
      setConnecting(false);
    }
  };

  return { address, setAddress, error, connecting, submit };
};
