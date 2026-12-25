'use strict';

/**
 * Base Provider Adapter Interface
 * All individual charging network / supplier adapters inherit from or implement this structure.
 */
class BaseProvider {
  constructor(definition) {
    this.definition = definition;
    this.id = definition.id;
    this.name = definition.name;
    this.provider = definition.provider;
    this.apiBase = definition.apiBase;
  }

  getDefinition() {
    return { ...this.definition };
  }

  /**
   * Authenticate credentials / validate token for this provider
   * @param {Object} params
   * @returns {Promise<{ ok: boolean, activeToken?: string, activeRefreshToken?: string, activeUser?: string, verifiedTariff?: string, discountPercent?: number, statusMessage?: string, error?: string }>}
   */
  async authenticate(params = {}) {
    throw new Error(`Method authenticate() not implemented for provider ${this.id}`);
  }

  /**
   * Optional: Fetch live dynamic pricing for a station or site from provider API
   * @param {string|number} stationOrSiteId
   * @param {Object} options
   * @returns {Promise<Object|null>}
   */
  async fetchLivePricing(stationOrSiteId, options = {}) {
    return null;
  }

  /**
   * Health / connectivity check for this provider's API endpoint
   * @returns {Promise<{ ok: boolean, latencyMs: number, status: string }>}
   */
  async testConnection() {
    const start = Date.now();
    try {
      if (!this.apiBase) return { ok: true, latencyMs: 0, status: 'no_remote_endpoint' };
      const res = await fetch(this.apiBase, {
        method: 'HEAD',
        signal: AbortSignal.timeout(4000)
      }).catch(() => null);
      return {
        ok: Boolean(res && res.status < 500),
        latencyMs: Date.now() - start,
        status: res ? `HTTP ${res.status}` : 'timeout_or_network_error'
      };
    } catch (err) {
      return { ok: false, latencyMs: Date.now() - start, status: err.message };
    }
  }
}

module.exports = BaseProvider;
