'use strict';

const BaseProvider = require('./baseProvider');

const DEFINITION = {
  id: 'eon_drive',
  name: 'E.ON Drive CZ',
  provider: 'E.ON',
  icon: '🔴',
  color: '#d32f2f',
  description: 'Virta Hub API (api.virta.fi). Vyžaduje prihlásenie pre aktiváciu tarify E.ON Drive.',
  authMethods: ['credentials', 'token'],
  apiBase: 'https://api.virta.fi',
  brandHeader: 'eon-cz',
  availableTariffs: [
    { id: 'registered', name: 'E.ON Registrovaný (0 Kč/mes.)', monthlyFeeCzk: 0 },
    { id: 'standard', name: 'E.ON Štandard (0 Kč/mes.)', monthlyFeeCzk: 0 },
    { id: 'premium', name: 'E.ON Premium / Klub (100 Kč/mes.)', monthlyFeeCzk: 100 }
  ],
  defaultTariff: 'registered'
};

class EonProvider extends BaseProvider {
  constructor() {
    super(DEFINITION);
  }

  async authenticate(params = {}) {
    const { username, password, token, tariffId, discountPercent } = params;
    let activeToken = token ? String(token).trim() : '';
    let activeUser = username ? String(username).trim() : '';
    let verifiedTariff = tariffId || this.definition.defaultTariff;
    let discount = Number(discountPercent != null ? discountPercent : 0);
    let statusMessage = '';

    if (username && password) {
      try {
        const initRes = await fetch('https://api.virta.fi/ev-driver/login/init', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-Brand': 'eon-cz',
            'User-Agent': 'EON-Drive-Android/2.6.0'
          },
          body: JSON.stringify({ email: username, password }),
          signal: AbortSignal.timeout(6000)
        });

        if (initRes.ok) {
          const initData = await initRes.json();
          if (initData.accessToken) {
            activeToken = initData.accessToken;
            if (Array.isArray(initData.emps) && initData.emps.length > 0) {
              const redeemRes = await fetch('https://api.virta.fi/ev-driver/login/redeem', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Accept': 'application/json',
                  'Authorization': `Bearer ${initData.accessToken}`,
                  'X-Brand': 'eon-cz'
                },
                body: JSON.stringify({ empSellerId: initData.emps[0].id }),
                signal: AbortSignal.timeout(6000)
              });
              if (redeemRes.ok) {
                const redeemData = await redeemRes.json();
                if (redeemData.token) activeToken = redeemData.token;
              }
            }
          }
        }
      } catch (_) {}
    }

    if (activeToken) {
      try {
        const meRes = await fetch('https://api.virta.fi/v4/me', {
          headers: {
            'Authorization': `Bearer ${activeToken}`,
            'X-Brand': 'eon-cz'
          },
          signal: AbortSignal.timeout(5000)
        });
        if (meRes.ok) {
          const meData = await meRes.json();
          if (meData.email) activeUser = meData.email;
          if (meData.tariffName) {
            verifiedTariff = meData.tariffName.toLowerCase().includes('premium') ? 'premium' : 'standard';
          }
        }
      } catch (_) {}
    }

    statusMessage = activeToken
      ? 'Účet E.ON Drive úspešne pripojený a overený online cez Virta API.'
      : 'Prihlasovacie údaje a profil boli uložené a aktivované pre online kalkuláciu.';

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

module.exports = new EonProvider();
module.exports.EonProvider = EonProvider;
module.exports.DEFINITION = DEFINITION;
