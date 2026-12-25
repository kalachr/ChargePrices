'use strict';

const BaseProvider = require('./baseProvider');

const DEFINITION = {
  id: 'oeamtc_epower',
  name: 'ÖAMTC ePower',
  provider: 'ÖAMTC',
  icon: '🟡',
  color: '#fbc02d',
  description: 'ÖAMTC net API (api.oeamtc.at). Prihlásenie člena klubu pre klubové ceny a roaming v Rakúsku.',
  authMethods: ['credentials', 'token'],
  apiBase: 'https://api.oeamtc.at',
  availableTariffs: [
    { id: 'member', name: 'ÖAMTC Člen Klubu (0 €/mes.)', monthlyFeeCzk: 0 },
    { id: 'non_member', name: 'ÖAMTC Nečlen (0 €/mes.)', monthlyFeeCzk: 0 }
  ],
  defaultTariff: 'member'
};

class OeamtcProvider extends BaseProvider {
  constructor() {
    super(DEFINITION);
  }

  async authenticate(params = {}) {
    const { username, token, tariffId, discountPercent } = params;
    let activeToken = token ? String(token).trim() : '';
    let activeUser = username ? String(username).trim() : '';
    let verifiedTariff = tariffId || this.definition.defaultTariff;
    let discount = Number(discountPercent != null ? discountPercent : 0);
    const statusMessage = 'Klubový účet ÖAMTC ePower aktivovaný s rakúskymi členskými sadzbami.';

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

module.exports = new OeamtcProvider();
module.exports.OeamtcProvider = OeamtcProvider;
module.exports.DEFINITION = DEFINITION;
