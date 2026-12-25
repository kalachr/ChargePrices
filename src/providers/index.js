'use strict';

const BaseProvider = require('./baseProvider');
const eonProvider = require('./eon');
const preProvider = require('./pre');
const octopusProvider = require('./octopus');
const cezProvider = require('./cez');
const lidlProvider = require('./lidl');
const oeamtcProvider = require('./oeamtc');
const zseProvider = require('./zse');
const enbwProvider = require('./enbw');
const teslaProvider = require('./tesla');
const omvProvider = require('./omvEmotion');

const PROVIDERS = {
  eon_drive: eonProvider,
  pre_point: preProvider,
  octopus_electroverse: octopusProvider,
  cez_futurego: cezProvider,
  lidl_plus: lidlProvider,
  oeamtc_epower: oeamtcProvider,
  zse_drive: zseProvider,
  enbw_mobility: enbwProvider,
  tesla_supercharger: teslaProvider,
  omv_emotion: omvProvider
};

const PROVIDER_LIST = [
  eonProvider,
  preProvider,
  octopusProvider,
  cezProvider,
  lidlProvider,
  oeamtcProvider,
  zseProvider,
  enbwProvider,
  teslaProvider,
  omvProvider
];

function getProvider(providerId) {
  if (!providerId) return null;
  const normalized = String(providerId).toLowerCase().trim();
  return PROVIDERS[normalized] || null;
}

function getAllProviders() {
  return [...PROVIDER_LIST];
}

function getProviderDefinitions() {
  return PROVIDER_LIST.map(p => p.getDefinition());
}

module.exports = {
  BaseProvider,
  PROVIDERS,
  getProvider,
  getAllProviders,
  getProviderDefinitions,
  eonProvider,
  preProvider,
  octopusProvider,
  cezProvider,
  lidlProvider,
  oeamtcProvider,
  zseProvider,
  enbwProvider,
  teslaProvider,
  omvProvider
};
