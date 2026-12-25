'use strict';

const crypto = require('crypto');
const BaseProvider = require('./baseProvider');

const DEFINITION = {
  id: 'tesla_supercharger',
  name: 'Tesla Supercharger',
  provider: 'Tesla',
  icon: '⚡',
  color: '#e82127',
  description: 'Oficiálne Tesla API & BFF GraphQL (apigateway-charging-bff.tesla.com). Umožňuje získať živé dynamické ceny pre majiteľov vozidiel Tesla aj ostatné EV s členstvom / bez členstva.',
  authMethods: ['token', 'credentials', 'oauth'],
  apiBase: 'https://apigateway-charging-bff.tesla.com',
  availableTariffs: [
    { id: 'tesla_member', name: 'Tesla Majiteľ / Člen Supercharger (8.90 Kč/kWh)', monthlyFeeCzk: 0 },
    { id: 'non_tesla', name: 'Iné vozidlo bez členstva (13.50 Kč/kWh)', monthlyFeeCzk: 0 }
  ],
  defaultTariff: 'tesla_member'
};

class TeslaProvider extends BaseProvider {
  constructor() {
    super(DEFINITION);
  }

  /**
   * Generates Tesla OAuth PKCE parameters and authorization URL
   */
  generateOAuthParams(options = {}) {
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
    const state = crypto.randomBytes(16).toString('hex');
    const clientId = (options && options.clientId) ? options.clientId.trim() : 'ownerapi';
    const redirectUri = (options && options.redirectUri) ? options.redirectUri.trim() : 'https://auth.tesla.com/void/callback';
    const scope = (options && options.scope) ? options.scope : 'openid email offline_access';
    const authUrl = `https://auth.tesla.com/oauth2/v3/authorize?client_id=${encodeURIComponent(clientId)}&code_challenge=${encodeURIComponent(codeChallenge)}&code_challenge_method=S256&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&state=${state}`;

    return {
      authUrl,
      codeVerifier,
      codeChallenge,
      state,
      redirectUri,
      clientId
    };
  }

  /**
   * Refreshes Tesla Access Token using a Refresh Token
   */
  async refreshToken(refreshToken, options = {}) {
    if (!refreshToken) throw new Error('Chýba Tesla refresh token');
    const clientId = (options && options.clientId) ? options.clientId.trim() : 'ownerapi';
    const bodyPayload = {
      grant_type: 'refresh_token',
      client_id: clientId,
      refresh_token: refreshToken.trim()
    };
    if (options && options.clientSecret) {
      bodyPayload.client_secret = options.clientSecret.trim();
    }

    const tokenRes = await fetch('https://auth.tesla.com/oauth2/v3/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'TeslaApp/4.13.0'
      },
      body: JSON.stringify(bodyPayload),
      signal: AbortSignal.timeout(10000)
    });

    const data = await tokenRes.json();
    if (!tokenRes.ok || !data.access_token) {
      throw new Error(data.error_description || data.error || 'Obnovenie Tesla tokenu zlyhalo');
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || refreshToken,
      expiresIn: data.expires_in
    };
  }

  /**
   * Exchanges authorization code from Tesla OAuth for Access and Refresh tokens
   */
  async exchangeCode(code, codeVerifier, options = {}) {
    if (!code) throw new Error('Chýba autorizačný kód Tesla');

    let cleanCode = code.trim();
    if (cleanCode.includes('code=')) {
      try {
        const u = new URL(cleanCode);
        cleanCode = u.searchParams.get('code') || cleanCode;
      } catch (_) {
        const match = cleanCode.match(/[?&]code=([^&]+)/);
        if (match) cleanCode = match[1];
      }
    }

    const clientId = (options && options.clientId) ? options.clientId.trim() : 'ownerapi';
    const redirectUri = (options && options.redirectUri) ? options.redirectUri.trim() : 'https://auth.tesla.com/void/callback';

    const bodyPayload = {
      grant_type: 'authorization_code',
      client_id: clientId,
      code: cleanCode,
      code_verifier: codeVerifier || '',
      redirect_uri: redirectUri
    };
    if (options && options.clientSecret) {
      bodyPayload.client_secret = options.clientSecret.trim();
    }

    const tokenRes = await fetch('https://auth.tesla.com/oauth2/v3/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'TeslaApp/4.13.0'
      },
      body: JSON.stringify(bodyPayload),
      signal: AbortSignal.timeout(10000)
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'Výmena kódu Tesla zlyhala');
    }

    return {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      expiresIn: tokenData.expires_in
    };
  }

  /**
   * Authenticate / validate tokens or credentials
   */
  async authenticate(params = {}) {
    const { username, token, refreshToken, tariffId, discountPercent, clientId, clientSecret } = params;
    let activeToken = token ? String(token).trim() : '';
    let activeRefreshToken = refreshToken ? String(refreshToken).trim() : '';
    let activeUser = username ? String(username).trim() : '';
    let verifiedTariff = tariffId || this.definition.defaultTariff;
    let discount = Number(discountPercent != null ? discountPercent : 0);
    let statusMessage = '';

    // If only refresh token provided without active access token, try refresh
    if (!activeToken && activeRefreshToken) {
      try {
        const refreshed = await this.refreshToken(activeRefreshToken, { clientId, clientSecret });
        activeToken = refreshed.accessToken;
        if (refreshed.refreshToken) activeRefreshToken = refreshed.refreshToken;
        statusMessage = 'Tesla Access Token bol úspešne vygenerovaný z Refresh Tokenu.';
      } catch (e) {
        statusMessage = `Tesla Refresh Token uložený (pokus o obnovu: ${e.message}).`;
      }
    }

    if (activeToken) {
      // Test token against Tesla Auth userinfo endpoint
      try {
        const testRes = await fetch('https://auth.tesla.com/oauth2/v3/userinfo', {
          headers: {
            'Authorization': `Bearer ${activeToken}`,
            'User-Agent': 'TeslaApp/4.13.0'
          },
          signal: AbortSignal.timeout(6000)
        });
        if (testRes.ok) {
          const userInfo = await testRes.json();
          if (userInfo.email) activeUser = userInfo.email;
          const dualMsg = activeRefreshToken ? ' (Access + Refresh token aktívne)' : '';
          statusMessage = `Účet Tesla úspešne overený online cez Tesla Auth API (${activeUser})${dualMsg}.`;
        } else if (testRes.status === 401 && activeRefreshToken) {
          // Expired access token - attempt refresh via refresh token
          try {
            const refreshed = await this.refreshToken(activeRefreshToken, { clientId, clientSecret });
            activeToken = refreshed.accessToken;
            if (refreshed.refreshToken) activeRefreshToken = refreshed.refreshToken;
            statusMessage = 'Tesla Access Token bol úspešne obnovený cez Refresh Token.';
          } catch (_) {
            statusMessage = 'Tesla tokeny boli uložené pre dopytovanie živých cien Supercharger.';
          }
        } else {
          statusMessage = 'Tesla token uložený pre dopytovanie živých cien Supercharger.';
        }
      } catch (_) {
        statusMessage = 'Tesla token uložený pre dopytovanie živých cien Supercharger.';
      }
    } else {
      const tariffLabel = verifiedTariff === 'tesla_member' ? 'Tesla Majiteľ / Člen' : 'Iné vozidlo bez členstva';
      statusMessage = `Profil Tesla aktivovaný s tarifou: ${tariffLabel}. Pre živé ceny z API doplňte Bearer/OAuth token.`;
    }

    return {
      ok: true,
      activeToken,
      activeRefreshToken,
      activeUser,
      verifiedTariff,
      discountPercent: discount,
      statusMessage
    };
  }

  /**
   * Queries live dynamic pricing for a Tesla site via BFF GraphQL
   */
  async fetchLivePricing(siteId, options = {}) {
    const { token, refreshToken, vehicleMakeType = 'TESLA', onTokenRefreshed } = options;
    let currentToken = token;
    let currentRefreshToken = refreshToken;

    if (!currentToken && !currentRefreshToken) {
      throw new Error('Tesla token nie je k dispozícii. Prihláste sa cez Tesla účet.');
    }

    if (!currentToken && currentRefreshToken) {
      const refreshed = await this.refreshToken(currentRefreshToken);
      currentToken = refreshed.accessToken;
      if (refreshed.refreshToken) currentRefreshToken = refreshed.refreshToken;
      if (typeof onTokenRefreshed === 'function') {
        onTokenRefreshed({ accessToken: currentToken, refreshToken: currentRefreshToken });
      }
    }

    const query = `
      query getChargingSiteInformation($id: ChargingSiteIdentifierInputType!, $vehicleMakeType: ChargingVehicleMakeTypeEnum, $deviceCountry: String!, $deviceLanguage: String!) {
        chargingSite(id: $id, vehicleMakeType: $vehicleMakeType, deviceCountry: $deviceCountry, deviceLanguage: $deviceLanguage) {
          id
          name
          address
          pricing {
            hasMembershipPricing
            userRates {
              activePricebook {
                charging {
                  rates
                  currencyCode
                  uom
                  touRates {
                    enabled
                    activeRatesByTime {
                      startTime
                      endTime
                      rates
                    }
                  }
                }
              }
            }
            memberRates {
              activePricebook {
                charging {
                  rates
                  currencyCode
                  uom
                  touRates {
                    enabled
                    activeRatesByTime {
                      startTime
                      endTime
                      rates
                    }
                  }
                }
              }
            }
          }
        }
      }
    `;

    const variables = {
      id: { siteId: String(siteId) },
      vehicleMakeType: vehicleMakeType === 'NON_TESLA' ? 'NON_TESLA' : 'TESLA',
      deviceCountry: 'CZ',
      deviceLanguage: 'cs'
    };

    const callBff = async (bearerToken) => {
      return fetch('https://apigateway-charging-bff.tesla.com/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${bearerToken}`,
          'User-Agent': 'TeslaApp/4.13.0'
        },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(7000)
      });
    };

    let res = await callBff(currentToken);
    let data = await res.json().catch(() => ({}));

    // If 401 Unauthorized and refresh token exists, refresh and retry once
    if ((res.status === 401 || data.errors?.[0]?.message?.toLowerCase().includes('unauthorized')) && currentRefreshToken) {
      try {
        const refreshed = await this.refreshToken(currentRefreshToken);
        currentToken = refreshed.accessToken;
        if (refreshed.refreshToken) currentRefreshToken = refreshed.refreshToken;
        if (typeof onTokenRefreshed === 'function') {
          onTokenRefreshed({ accessToken: currentToken, refreshToken: currentRefreshToken });
        }
        res = await callBff(currentToken);
        data = await res.json().catch(() => ({}));
      } catch (_) {}
    }

    if (!res.ok || data.errors) {
      const errMsg = data.errors?.[0]?.message || 'GraphQL chyba Tesla BFF pri sťahovaní cien';
      throw new Error(errMsg);
    }

    return data.data?.chargingSite;
  }
}

module.exports = new TeslaProvider();
module.exports.TeslaProvider = TeslaProvider;
module.exports.DEFINITION = DEFINITION;
