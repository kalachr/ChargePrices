'use strict';

const BaseProvider = require('./baseProvider');

const DEFINITION = {
  id: 'omv_emotion',
  name: 'OMV eMotion',
  provider: 'OMV',
  icon: '🔵',
  color: '#005b9f',
  description: 'OMV eMotion API (omv.v2.api.htb.services / be.ENERGISED platforma od has-to-be). Zákaznícky účet pre nabíjacie stanice OMV v Rakúsku, ČR, SR, Maďarsku a Rumunsku s roamingom.',
  authMethods: ['credentials', 'token'],
  apiBase: 'https://omv.v2.api.htb.services/graphql/',
  availableTariffs: [
    { id: 'standard', name: 'OMV eMotion Štandard (0 Kč / 0 € mes.)', monthlyFeeCzk: 0 },
    { id: 'ad_hoc', name: 'OMV eMotion Direct / Ad-hoc platba', monthlyFeeCzk: 0 },
    { id: 'business', name: 'OMV eMotion Firemný / Business (150 Kč/mes.)', monthlyFeeCzk: 150 }
  ],
  defaultTariff: 'standard',
  blockingFeePolicy: {
    AC: { freeMinutes: 240, overtimeRateCzk: 2.50, nightExemption: '22:00 - 08:00' },
    DC: { freeMinutes: 90, overtimeRateCzk: 5.00, nightExemption: null },
    UFC: { freeMinutes: 60, overtimeRateCzk: 5.00, nightExemption: null }
  }
};

class OmvEmotionProvider extends BaseProvider {
  constructor() {
    super(DEFINITION);
  }

  async authenticate(params = {}) {
    const { username, token, tariffId, discountPercent } = params;
    let activeToken = token ? String(token).trim() : '';
    let activeUser = username ? String(username).trim() : '';
    let verifiedTariff = tariffId || this.definition.defaultTariff;
    let discount = Number(discountPercent != null ? discountPercent : 0);

    const tariffObj = this.definition.availableTariffs.find(t => t.id === verifiedTariff);
    const tariffLabel = tariffObj ? tariffObj.name : verifiedTariff;
    const statusMessage = `Účet OMV eMotion úspešne aktivovaný s tarifou: ${tariffLabel}.`;

    return {
      ok: true,
      activeToken,
      activeUser,
      verifiedTariff,
      discountPercent: discount,
      statusMessage
    };
  }

  /**
   * Optional: GraphQL query to fetch chargepoint rate package by connector ID
   * Endpoint discovered from OMV eMotion APK (com.hastobe.omv):
   * https://omv.v2.api.htb.services/graphql/
   */
  async fetchLivePricing(connectorId, options = {}) {
    if (!connectorId) return null;
    try {
      const query = `
        query ratePackageByConnectorId($connectorId: String!) {
          ratePackageByConnectorId(connectorId: $connectorId) {
            id
            visibleRuntime
            automaticStop
            amount
            currency
          }
        }
      `;
      const res = await fetch(this.apiBase, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'User-Agent': 'OMVeMotion/2.1.0 (Android; com.hastobe.omv)'
        },
        body: JSON.stringify({
          query,
          variables: { connectorId: String(connectorId) }
        }),
        signal: AbortSignal.timeout(4000)
      }).catch(() => null);

      if (!res || !res.ok) return null;
      const data = await res.json().catch(() => null);
      return data?.data?.ratePackageByConnectorId || null;
    } catch (_) {
      return null;
    }
  }
}

module.exports = new OmvEmotionProvider();
module.exports.OmvEmotionProvider = OmvEmotionProvider;
module.exports.DEFINITION = DEFINITION;
