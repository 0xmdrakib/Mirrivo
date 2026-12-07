'use strict';

const OFFICIAL_SITE = 'https://chromemirror.rakibhq.xyz';
const DEFAULT_LICENSE_API_URL = `${OFFICIAL_SITE}/api/v1/license`;
const LICENSE_PURCHASE_URL = `${OFFICIAL_SITE}/#pricing`;

function selectLicenseApiUrl({
  isPackaged = false,
  environmentUrl = '',
  configuredUrl = '',
} = {}) {
  const environment = String(environmentUrl || '').trim();
  const configured = String(configuredUrl || '').trim();

  if (!isPackaged && environment) return environment.replace(/\/$/, '');
  if (configured) return configured.replace(/\/$/, '');
  return DEFAULT_LICENSE_API_URL;
}

module.exports = {
  DEFAULT_LICENSE_API_URL,
  LICENSE_PURCHASE_URL,
  selectLicenseApiUrl,
};
