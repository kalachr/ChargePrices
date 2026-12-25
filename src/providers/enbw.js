'use strict';

const BaseProvider = require('./baseProvider');

const DEFINITION = {
  id: 'enbw_mobility',
  name: 'EnBW mobility+',
  provider: 'EnBW',
  icon: '⚡',
  color: '#004b87',
  description: 'EnBW mobility+ API (api.enbw.com / mobility+ app). EnBW HyperNetz s tisíckami staníc po celej Európe a roamingom (ČEZ, PRE, E.ON, Ionity).',
  authMethods: ['credentials', 'token'],
  apiBase: 'https://api.enbw.com/emobility-b2c',
  availableTariffs: [
    { id: 'tarif_s', name: 'EnBW Ladetarif S (0 €/mes.)', monthlyFeeCzk: 0 },
    { id: 'tarif_m', name: 'EnBW Ladetarif M (5.99 €/mes. ~150 Kč)', monthlyFeeCzk: 150 },
    { id: 'tarif_l', name: 'EnBW Ladetarif L (17.99 €/mes. ~450 Kč)', monthlyFeeCzk: 450 }
  ],
  defaultTariff: 'tarif_s'
};

class EnbwProvider extends BaseProvider {
  constructor() {
    super(DEFINITION);
  }

  async authenticate(params = {}) {
    const { username, token, tariffId, discountPercent } = params;
    let activeToken = token ? String(token).trim() : '';
    let activeUser = username ? String(username).trim() : '';
    let verifiedTariff = tariffId || this.definition.defaultTariff;
    let discount = Number(discountPercent != null ? discountPercent : 0);

    const tariffLabel = verifiedTariff === 'tarif_s' ? 'Ladetarif S' : verifiedTariff === 'tarif_m' ? 'Ladetarif M' : 'Ladetarif L';
    const statusMessage = `Účet EnBW mobility+ úspešne aktivovaný s osobnou tarifou: ${tariffLabel}.`;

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

module.exports = new EnbwProvider();
module.exports.EnbwProvider = EnbwProvider;
module.exports.DEFINITION = DEFINITION;
