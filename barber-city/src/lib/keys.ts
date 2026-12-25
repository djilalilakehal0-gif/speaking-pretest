import { isShopApp } from './env';

/** Device storage key: set once the introduction has been seen. */
export const ONBOARDED = 'barber-city-onboarded';
/** Set once the web version has explained how to install itself. On the web both apps share one storage. */
export const INSTALL_HINT = isShopApp ? 'barber-city-manager-install-hint' : 'barber-city-install-hint';
