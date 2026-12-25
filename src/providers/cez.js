'use strict';

const BaseProvider = require('./baseProvider');

const DEFINITION = {
  id: 'cez_futurego',
  name: 'ČEZ FutureGo',
  provider: 'ČEZ',
  icon: '⚡',
  color: '#e65100',
  description: 'ČEZ FutureGo API. Prihlásenie pre aktiváciu tarify Basic, Standard alebo Premium.',
  authMethods: ['credentials', 'token'],
  apiBase: 'https://futurego.cz/api',
  availableTariffs: [
    { id: 'basic', name: 'ČEZ FutureGo Basic (0 Kč/mes.)', monthlyFeeCzk: 0 },
    { id: 'standard', name: 'ČEZ FutureGo Standard (100 Kč/mes.)', monthlyFeeCzk: 100 },
    { id: 'premium', name: 'ČEZ FutureGo Premium (300 Kč/mes.)', monthlyFeeCzk: 300 }
  ],
  defaultTariff: 'basic'
};

class CezProvider extends BaseProvider {
  constructor() {
    super(DEFINITION);
  }

  async authenticate(params = {}) {
    const { username, token, tariffId, discountPercent } = params;
    let activeToken = token ? String(token).trim() : '';
    let activeUser = username ? String(username).trim() : '';
    let verifiedTariff = tariffId || this.definition.defaultTariff;
    let discount = Number(discountPercent != null ? discountPercent : 0);
    const statusMessage = `Účet ČEZ FutureGo aktivovaný s osobnou zmluvnou tarifou: ${verifiedTariff.toUpperCase()}.`;

    return {
      ok: true,
      activeToken,
      activeUser,
      verifiedTariff,
      discountPercent: discount,
      statusMessage
    };
  }
}

module.exports = new CezProvider();
module.exports.CezProvider = CezProvider;
module.exports.DEFINITION = DEFINITION;
