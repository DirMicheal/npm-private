import { AuthPlugin } from './auth-plugin';
import { StoragePlugin } from './storage-plugin';

export { AuthPlugin, AuthPluginConfig } from './auth-plugin';
export { StoragePlugin, StoragePluginConfig } from './storage-plugin';

export default {
  auth: AuthPlugin,
  storage: StoragePlugin,
};
