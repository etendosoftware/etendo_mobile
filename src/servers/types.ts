// Kind of Etendo server. 'demo' is only used for the Etendo demo environment.
export type ServerType = 'pro' | 'test' | 'dev' | 'demo';

// A server saved on this device. `url` is always normalized
// (see normalizeServerUrl): scheme + host + context path, no trailing slash.
export interface Server {
  id: string;
  name: string;
  type: ServerType;
  url: string;
}

// What a server says about itself when the app connects to it.
// Every field is optional: older servers report nothing.
export interface ServerInfo {
  name?: string;
  type?: ServerType;
}

// Types the user can pick in the server form (demo is never picked by hand).
export const SELECTABLE_SERVER_TYPES: ServerType[] = ['pro', 'test', 'dev'];
