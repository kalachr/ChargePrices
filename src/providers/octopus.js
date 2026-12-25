'use strict';

const BaseProvider = require('./baseProvider');

const DEFINITION = {
  id: 'octopus_electroverse',
  name: 'Octopus Electroverse',
  provider: 'Octopus Energy',
  icon: '🐙',
  color: '#311b92',
  description: 'Apollo GraphQL API (api.electroverse.com). Prihlásenie odhaľuje 5–10% zľavu pre zákazníkov Octopus Energy.',
  authMethods: ['credentials', 'token'],
  apiBase: 'https://api.electroverse.com/graphql/',
  availableTariffs: [
    { id: 'standard', name: 'Electroverse Štandard (0 Kč/mes.)', monthlyFeeCzk: 0 },
    { id: 'octopus_energy_client', name: 'Electroverse s odberom elektriny Octopus (5% zľava)', monthlyFeeCzk: 0 },
    { id: 'octopus_ev_fleet', name: 'Electroverse Fleet & Business (10% zľava)', monthlyFeeCzk: 0 }
  ],
  defaultTariff: 'standard'
};

class OctopusProvider extends BaseProvider {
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
        const gqlQuery = `query UserProfile { me { id email firstName lastName } }`;
        const gqlRes = await fetch('https://api.electroverse.com/graphql/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${activeToken}`
          },
          body: JSON.stringify({ query: gqlQuery }),
          signal: AbortSignal.timeout(5000)
        });
        if (gqlRes.ok) {
          const gqlData = await gqlRes.json();
          if (gqlData.data?.me?.email) {
            activeUser = gqlData.data.me.email;
            statusMessage = `Prihlásený ako ${gqlData.data.me.firstName || ''} ${gqlData.data.me.lastName || ''} (${activeUser}).`;
          }
        }
      } catch (_) {}
    }

    if (!statusMessage) {
      statusMessage = 'Účet Octopus Electroverse aktivovaný pre osobný cenník.';
    }
    if (verifiedTariff === 'octopus_energy_client' && discount === 0) discount = 5;
    if (verifiedTariff === 'octopus_ev_fleet' && discount === 0) discount = 10;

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

module.exports = new OctopusProvider();
module.exports.OctopusProvider = OctopusProvider;
module.exports.DEFINITION = DEFINITION;
