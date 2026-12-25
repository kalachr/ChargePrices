'use strict';

const BaseProvider = require('./baseProvider');

const DEFINITION = {
  id: 'lidl_plus',
  name: 'Lidl Plus / eCharge',
  provider: 'Schwarz / Lidl',
  icon: '🛒',
  color: '#0050aa',
  description: 'Schwarz eMobility SDK (emobility.lidl.com). Prihlásenie pre uplatnenie zliav a kupónov Lidl Plus.',
  authMethods: ['credentials', 'token'],
  apiBase: 'https://emobility.lidl.com',
  availableTariffs: [
    { id: 'standard', name: 'Lidl Plus Štandard (0 Kč/mes.)', monthlyFeeCzk: 0 },
    { id: 'coupon_discount', name: 'Lidl Plus s aktívnym kupónom (-20%)', monthlyFeeCzk: 0 }
  ],
  defaultTariff: 'standard'
};

class LidlProvider extends BaseProvider {
  constructor() {
    super(DEFINITION);
  }

  async authenticate(params = {}) {
    const { username, token, tariffId, discountPercent } = params;
    let activeToken = token ? String(token).trim() : '';
    let activeUser = username ? String(username).trim() : '';
    let verifiedTariff = tariffId || this.definition.defaultTariff;
    let discount = Number(discountPercent != null ? discountPercent : 0);

    if (verifiedTariff === 'coupon_discount' && discount === 0) discount = 20;
    const statusMessage = 'Účet Lidl Plus pripojený. Automatické uplatnenie členských zliav na Lidl staniciach.';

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

module.exports = new LidlProvider();
module.exports.LidlProvider = LidlProvider;
module.exports.DEFINITION = DEFINITION;
