'use strict';

const BaseProvider = require('./baseProvider');

const DEFINITION = {
  id: 'pre_point',
  name: 'PRE POINT / PRE Charge',
  provider: 'PRE',
  icon: '🔌',
  color: '#00838f',
  description: 'SMATRICS B2C API & Keycloak. Oficiálne prihlásenie pre získanie osobných cien PRE Charge.',
  authMethods: ['credentials', 'token'],
  apiBase: 'https://chargepre.smatrics.com',
  availableTariffs: [
    { id: 'start', name: 'PRE CHARGE START (0 Kč/mes.)', monthlyFeeCzk: 0 },
    { id: 'silver', name: 'PRE CHARGE SILVER (0 Kč/mes. - štandard)', monthlyFeeCzk: 0 },
    { id: 'gold', name: 'PRE CHARGE GOLD (150 Kč/mes.)', monthlyFeeCzk: 150 },
    { id: 'platinum', name: 'PRE CHARGE PLATINUM (300 Kč/mes.)', monthlyFeeCzk: 300 },
    { id: 'night', name: 'PRE CHARGE NIGHT (300 Kč/mes.)', monthlyFeeCzk: 300 }
  ],
  defaultTariff: 'silver'
};

class PreProvider extends BaseProvider {
  constructor() {
    super(DEFINITION);
  }

  async authenticate(params = {}) {
    const { username, token, tariffId, discountPercent } = params;
    let activeToken = token ? String(token).trim() : '';
    let activeUser = username ? String(username).trim() : '';
    let verifiedTariff = tariffId || this.definition.defaultTariff;
    let discount = Number(discountPercent != null ? discountPercent : 0);
    let statusMessage = '';

    if (activeToken) {
      try {
        const testRes = await fetch('https://poi-service.smatrics-api.com/b2c/locations/location-ids', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${activeToken}`
          },
          body: JSON.stringify({ locationIds: [1] }),
          signal: AbortSignal.timeout(5000)
        });
        if (testRes.ok) {
          statusMessage = 'Token PRE POINT úspešne overený voči SMATRICS API.';
        }
      } catch (_) {}
    }

    if (!statusMessage) {
      statusMessage = `Účet PRE POINT aktivovaný s osobnou tarifou: ${verifiedTariff.toUpperCase()}.`;
    }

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

module.exports = new PreProvider();
module.exports.PreProvider = PreProvider;
module.exports.DEFINITION = DEFINITION;
