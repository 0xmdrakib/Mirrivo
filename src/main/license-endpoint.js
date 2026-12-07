'use strict';

const OFFICIAL_SITE = 'https://mirrivo.rakibhq.xyz';
const DEFAULT_LICENSE_API_URL = `${OFFICIAL_SITE}/api/v1/license`;
const LICENSE_PURCHASE_URL = `${OFFICIAL_SITE}/#pricing`;
const LEGACY_LICENSE_API_URL = 'https://chromemirror.rakibhq.xyz/api/v1/license';

function selectLicenseApiUrl({
  isPackaged = false,
  environmentUrl = '',
  configuredUrl = '',
} = {}) {
  const environment = String(environmentUrl || '').trim();
  const configured = String(configuredUrl || '').trim().replace(/\/$/, '');

  if (!isPackaged && environment) return environment.replace(/\/$/, '');
  if (configured && configured !== LEGACY_LICENSE_API_URL) return configured;
  return DEFAULT_LICENSE_API_URL;
}

module.exports = {
  DEFAULT_LICENSE_API_URL,
  LICENSE_PURCHASE_URL,
  selectLicenseApiUrl,
};
