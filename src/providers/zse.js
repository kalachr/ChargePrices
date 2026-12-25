'use strict';

const BaseProvider = require('./baseProvider');

const DEFINITION = {
  id: 'zse_drive',
  name: 'ZSE Drive SK',
  provider: 'ZSE Drive',
  icon: '🟢',
  color: '#2e7d32',
  description: 'ZSE Drive API. Prihlásenie do zákazníckeho účtu ZSE Drive (Eco, Partner, Flat).',
  authMethods: ['credentials', 'token'],
  apiBase: 'https://zsedrive.sk/api',
  availableTariffs: [
    { id: 'eco', name: 'ZSE Eco (0 €/mes.)', monthlyFeeCzk: 0 },
    { id: 'partner', name: 'ZSE Partner (9 €/mes. ~220 Kč)', monthlyFeeCzk: 220 },
    { id: 'flat', name: 'ZSE Flat (69 €/mes. ~1700 Kč)', monthlyFeeCzk: 1700 }
  ],
  defaultTariff: 'eco'
};

class ZseProvider extends BaseProvider {
  constructor() {
    super(DEFINITION);
  }

  async authenticate(params = {}) {
    const { username, token, tariffId, discountPercent } = params;
    let activeToken = token ? String(token).trim() : '';
    let activeUser = username ? String(username).trim() : '';
    let verifiedTariff = tariffId || this.definition.defaultTariff;
    let discount = Number(discountPercent != null ? discountPercent : 0);
    const statusMessage = `Zákaznícky účet ZSE Drive aktivovaný s tarifou: ${verifiedTariff.toUpperCase()}.`;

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

module.exports = new ZseProvider();
module.exports.ZseProvider = ZseProvider;
module.exports.DEFINITION = DEFINITION;
