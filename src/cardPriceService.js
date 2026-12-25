'use strict';

const fs = require('fs');
const path = require('path');
const { convertCurrencyViaCnb } = require('./cnbService');
const { getPersonalDiscount } = require('./providerAuthService');

/**
 * Card & Tariff Price Comparison Service
 * Provides precise price calculation for charging stations across different charging cards:
 *  1. ČEZ FutureGo (Official 10/2026 pricelist: Basic, Standard, Premium + Roaming)
 *  2. PRE POINT (Official 12/2025-2026 pricelist: START, SILVER, GOLD, PLATINUM, NIGHT + Roaming)
 *  3. Octopus Electroverse (Standard Roaming Card with live/HAR price matrix)
 *  4. E.ON Drive CZ (Standard & Premium)
 *  5. ZSE Drive SK (Eco & Partner)
 *  6. Extensible User Cards: Allows adding custom user cards (e.g., Chargee, Shell, Ionity, etc.)
 *
 * Supports ČNB exchange rates for multi-currency conversion (CZK, EUR, PLN, etc.).
 */

const USER_CARDS_FILE = path.resolve(__dirname, '../data/user_cards.json');

// Built-in Standard Cards & Official Tariffs
const BUILT_IN_CARDS = [
  {
    id: 'cez_futurego',
    name: 'ČEZ FutureGo',
    provider: 'ČEZ',
    icon: '⚡',
    color: '#e65100',
    description: 'Oficiálny cenník ČEZ FutureGo (10/2026). Výhodné na staniciach ČEZ a roamingových partneroch.',
    isDefaultActive: true,
    onlineImplemented: true,
    availableTariffs: [
      { id: 'basic', name: 'Basic (bez paušálu)', monthlyFeeCzk: 0 },
      { id: 'standard', name: 'Standard (100 Kč/mes.)', monthlyFeeCzk: 100 },
      { id: 'premium', name: 'Premium (300 Kč/mes.)', monthlyFeeCzk: 300 }
    ],
    selectedTariff: 'basic',
    // Own network rates:
    rates: {
      basic: {
        AC: { priceKwh: 9.90, freeMin: 480, overtimeRateMin: 2.00 },
        DC: { priceKwh: 12.90, freeMin: 90, overtimeRateMin: 2.00 },
        UFC: { priceKwh: 15.90, freeMin: 45, overtimeRateMin: 2.00 }
      },
      standard: {
        AC: { priceKwh: 9.90, freeMin: 480, overtimeRateMin: 2.00 },
        DC: { priceKwh: 12.40, freeMin: 90, overtimeRateMin: 2.00 },
        UFC: { priceKwh: 14.40, freeMin: 45, overtimeRateMin: 2.00 }
      },
      premium: {
        AC: { priceKwh: 9.90, freeMin: 480, overtimeRateMin: 2.00 },
        DC: { priceKwh: 11.40, freeMin: 90, overtimeRateMin: 2.00 },
        UFC: { priceKwh: 13.40, freeMin: 45, overtimeRateMin: 2.00 }
      }
    },
    // Roaming partner rates in CZ (same across Basic, Standard, Premium per official pricelist)
    roamingRatesCz: {
      'PRE': { AC: { priceKwh: 12.40, freeMin: 180, overtimeRateMin: 2.00 }, DC: { priceKwh: 18.40, freeMin: 60, overtimeRateMin: 3.00 }, UFC: { priceKwh: 19.40, freeMin: 30, overtimeRateMin: 3.00 } },
      'EON': { AC: { priceKwh: 15.90, freeMin: 480, overtimeRateMin: 2.00 }, DC: { priceKwh: 18.90, freeMin: 60, overtimeRateMin: 4.00 }, UFC: { priceKwh: 20.90, freeMin: 45, overtimeRateMin: 4.00 } },
      'EON_UFC': { AC: { priceKwh: 13.40, freeMin: 480, overtimeRateMin: 2.00 }, DC: { priceKwh: 18.40, freeMin: 120, overtimeRateMin: 2.00 }, UFC: { priceKwh: 21.40, freeMin: 45, overtimeRateMin: 2.00 } },
      'LIDL': { AC: { priceKwh: 9.90, freeMin: 480, overtimeRateMin: 2.00 }, DC: { priceKwh: 12.40, freeMin: 90, overtimeRateMin: 2.00 }, UFC: { priceKwh: 12.40, freeMin: 90, overtimeRateMin: 2.00 } },
      'IONITY': { AC: { priceKwh: 23.90, freeMin: 60, overtimeRateMin: 2.90 }, DC: { priceKwh: 23.90, freeMin: 60, overtimeRateMin: 2.90 }, UFC: { priceKwh: 23.90, freeMin: 60, overtimeRateMin: 2.90 } },
      'SHELL': { AC: { priceKwh: 16.40, freeMin: 90, overtimeRateMin: 2.00 }, DC: { priceKwh: 16.40, freeMin: 90, overtimeRateMin: 2.00 }, UFC: { priceKwh: 16.40, freeMin: 45, overtimeRateMin: 2.00 } },
      'ORLEN': { AC: { priceKwh: 12.90, freeMin: 45, overtimeRateMin: 2.00 }, DC: { priceKwh: 12.90, freeMin: 45, overtimeRateMin: 2.00 }, UFC: { priceKwh: 12.90, freeMin: 45, overtimeRateMin: 2.00 } },
      'INNOGY': { AC: { priceKwh: 12.40, freeMin: 480, overtimeRateMin: 2.00 }, DC: { priceKwh: 19.40, freeMin: 90, overtimeRateMin: 2.00 }, UFC: { priceKwh: 19.40, freeMin: 90, overtimeRateMin: 2.00 } },
      'CHARGEE': { AC: { priceKwh: 19.40, freeMin: 480, overtimeRateMin: 2.00 }, DC: { priceKwh: 23.90, freeMin: 90, overtimeRateMin: 2.00 }, UFC: { priceKwh: 25.40, freeMin: 60, overtimeRateMin: 2.00 } },
      'EUROCHARGE': { AC: { priceKwh: 11.40, freeMin: 480, overtimeRateMin: 2.00 }, DC: { priceKwh: 14.40, freeMin: 15, overtimeRateMin: 2.00 }, UFC: { priceKwh: 16.40, freeMin: 15, overtimeRateMin: 2.00 } }
    },
    // Roaming foreign (mimo ČR)
    roamingRatesEu: {
      AC: { priceKwh: 15.90, freeMin: 480, overtimeRateMin: 3.00 },
      DC: { priceKwh: 18.90, freeMin: 90, overtimeRateMin: 4.00 },
      UFC: { priceKwh: 21.90, freeMin: 45, overtimeRateMin: 4.00 }
    }
  },
  {
    id: 'pre_point',
    name: 'PRE POINT',
    provider: 'PRE',
    icon: '🔌',
    color: '#00838f',
    description: 'Oficiálny cenník PRE POINT (od 1. 12. 2025). Najhustejšia sieť v Prahe.',
    isDefaultActive: true,
    onlineImplemented: true,
    availableTariffs: [
      { id: 'start', name: 'PRE CHARGE START (0 Kč/mes.)', monthlyFeeCzk: 0 },
      { id: 'silver', name: 'PRE CHARGE SILVER (0 Kč/mes. - štandard)', monthlyFeeCzk: 0 },
      { id: 'gold', name: 'PRE CHARGE GOLD (150 Kč/mes.)', monthlyFeeCzk: 150 },
      { id: 'platinum', name: 'PRE CHARGE PLATINUM (300 Kč/mes.)', monthlyFeeCzk: 300 },
      { id: 'night', name: 'PRE CHARGE NIGHT (300 Kč/mes. - nočné nabíjanie)', monthlyFeeCzk: 300 }
    ],
    selectedTariff: 'silver',
    // Own network rates:
    rates: {
      start: {
        AC: { priceKwh: 9.00, freeMin: 180, overtimeRateMin: 1.00 },
        DC: { priceKwh: 12.00, freeMin: 60, overtimeRateMin: 1.00 },
        UFC: { priceKwh: 14.00, freeMin: 30, overtimeRateMin: 2.00 }
      },
      silver: {
        AC: { priceKwh: 8.00, freeMin: 180, overtimeRateMin: 0.50 },
        DC: { priceKwh: 11.00, freeMin: 60, overtimeRateMin: 1.00 },
        UFC: { priceKwh: 13.00, freeMin: 30, overtimeRateMin: 2.00 }
      },
      gold: {
        AC: { priceKwh: 7.00, freeMin: 180, overtimeRateMin: 0.50 },
        DC: { priceKwh: 10.00, freeMin: 60, overtimeRateMin: 1.00 },
        UFC: { priceKwh: 12.00, freeMin: 30, overtimeRateMin: 2.00 }
      },
      platinum: {
        AC: { priceKwh: 7.00, freeMin: 240, overtimeRateMin: 0.50 },
        DC: { priceKwh: 10.00, freeMin: 90, overtimeRateMin: 1.00 },
        UFC: { priceKwh: 11.00, freeMin: 60, overtimeRateMin: 2.00 }
      },
      night: {
        AC: { priceKwh: 8.00, freeMin: 240, overtimeRateMin: 0.50 }, // 0 Kč/min in night 22-06
        DC: { priceKwh: 11.00, freeMin: 60, overtimeRateMin: 1.00 },
        UFC: { priceKwh: 13.00, freeMin: 30, overtimeRateMin: 2.00 }
      }
    },
    // Roaming with PRE chip
    roamingRatesCz: {
      'CEZ': { AC: { priceKwh: 11.50, freeMin: 180, overtimeRateMin: 1.00 }, DC: { priceKwh: 16.50, freeMin: 60, overtimeRateMin: 2.00 }, UFC: { priceKwh: 18.00, freeMin: 30, overtimeRateMin: 2.00 } },
      'EON': { AC: { priceKwh: 12.00, freeMin: 180, overtimeRateMin: 1.00 }, DC: { priceKwh: 17.50, freeMin: 60, overtimeRateMin: 2.00 }, UFC: { priceKwh: 19.50, freeMin: 30, overtimeRateMin: 2.00 } },
      'IONITY': { AC: { priceKwh: 22.00, freeMin: 60, overtimeRateMin: 2.00 }, DC: { priceKwh: 22.00, freeMin: 60, overtimeRateMin: 2.00 }, UFC: { priceKwh: 22.00, freeMin: 60, overtimeRateMin: 2.00 } }
    },
    roamingRatesEu: {
      AC: { priceKwh: 14.50, freeMin: 180, overtimeRateMin: 2.00 },
      DC: { priceKwh: 19.00, freeMin: 60, overtimeRateMin: 3.00 },
      UFC: { priceKwh: 22.00, freeMin: 30, overtimeRateMin: 3.00 }
    }
  },
  {
    id: 'octopus_electroverse',
    name: 'Octopus Electroverse',
    provider: 'Octopus Energy',
    icon: '🐙',
    color: '#311b92',
    description: 'Jedna karta a aplikácia pre tisíce sietí po celej Európe bez mesačného poplatku.',
    isDefaultActive: true,
    onlineImplemented: true,
    availableTariffs: [
      { id: 'standard', name: 'Electroverse Standard (0 Kč/mes.)', monthlyFeeCzk: 0 }
    ],
    selectedTariff: 'standard',
    // Default matrix per network in CZ / EU
    rates: {
      standard: {
        AC: { priceKwh: 11.50, freeMin: 240, overtimeRateMin: 1.50 },
        DC: { priceKwh: 15.00, freeMin: 90, overtimeRateMin: 2.00 },
        UFC: { priceKwh: 17.50, freeMin: 60, overtimeRateMin: 2.50 }
      }
    },
    networkOverrides: {
      'PRE': { AC: { priceKwh: 10.20, freeMin: 180, overtimeRateMin: 0.80 }, DC: { priceKwh: 14.20, freeMin: 60, overtimeRateMin: 1.20 }, UFC: { priceKwh: 16.50, freeMin: 30, overtimeRateMin: 2.00 } },
      'CEZ': { AC: { priceKwh: 11.00, freeMin: 480, overtimeRateMin: 2.00 }, DC: { priceKwh: 15.50, freeMin: 90, overtimeRateMin: 2.00 }, UFC: { priceKwh: 18.00, freeMin: 45, overtimeRateMin: 2.00 } },
      'EON': { AC: { priceKwh: 11.80, freeMin: 180, overtimeRateMin: 1.50 }, DC: { priceKwh: 15.80, freeMin: 60, overtimeRateMin: 2.00 }, UFC: { priceKwh: 18.50, freeMin: 45, overtimeRateMin: 2.00 } },
      'IONITY': { AC: { priceKwh: 19.80, freeMin: 60, overtimeRateMin: 2.50 }, DC: { priceKwh: 19.80, freeMin: 60, overtimeRateMin: 2.50 }, UFC: { priceKwh: 19.80, freeMin: 60, overtimeRateMin: 2.50 } },
      'TESLA': { AC: { priceKwh: 14.50, freeMin: 60, overtimeRateMin: 10.00 }, DC: { priceKwh: 14.50, freeMin: 60, overtimeRateMin: 10.00 }, UFC: { priceKwh: 14.50, freeMin: 60, overtimeRateMin: 10.00 } },
      'ZSE': { AC: { priceKwh: 10.80, freeMin: 180, overtimeRateMin: 1.00 }, DC: { priceKwh: 15.20, freeMin: 60, overtimeRateMin: 1.50 }, UFC: { priceKwh: 17.90, freeMin: 30, overtimeRateMin: 2.00 } },
      'ENBW': { AC: { priceKwh: 14.50, freeMin: 240, overtimeRateMin: 2.50 }, DC: { priceKwh: 18.50, freeMin: 60, overtimeRateMin: 2.50 }, UFC: { priceKwh: 19.50, freeMin: 45, overtimeRateMin: 2.50 } },
      'ALLEGO': { AC: { priceKwh: 13.90, freeMin: 240, overtimeRateMin: 2.00 }, DC: { priceKwh: 18.50, freeMin: 60, overtimeRateMin: 2.50 }, UFC: { priceKwh: 20.50, freeMin: 45, overtimeRateMin: 2.50 } },
      'FASTNED': { AC: { priceKwh: 14.00, freeMin: 240, overtimeRateMin: 2.00 }, DC: { priceKwh: 18.90, freeMin: 60, overtimeRateMin: 2.50 }, UFC: { priceKwh: 20.90, freeMin: 45, overtimeRateMin: 2.50 } },
      'TOTALENERGIES': { AC: { priceKwh: 13.50, freeMin: 240, overtimeRateMin: 2.00 }, DC: { priceKwh: 17.90, freeMin: 60, overtimeRateMin: 2.50 }, UFC: { priceKwh: 19.90, freeMin: 45, overtimeRateMin: 2.50 } },
      'ARAL_PULSE': { AC: { priceKwh: 14.50, freeMin: 240, overtimeRateMin: 2.50 }, DC: { priceKwh: 19.00, freeMin: 60, overtimeRateMin: 2.50 }, UFC: { priceKwh: 20.50, freeMin: 45, overtimeRateMin: 2.50 } },
      'EWE_GO': { AC: { priceKwh: 13.20, freeMin: 240, overtimeRateMin: 2.00 }, DC: { priceKwh: 17.50, freeMin: 60, overtimeRateMin: 2.00 }, UFC: { priceKwh: 19.50, freeMin: 45, overtimeRateMin: 2.00 } },
      'STADTWERKE': { AC: { priceKwh: 13.00, freeMin: 240, overtimeRateMin: 2.00 }, DC: { priceKwh: 17.00, freeMin: 60, overtimeRateMin: 2.00 }, UFC: { priceKwh: 19.00, freeMin: 45, overtimeRateMin: 2.00 } },
      'VATTENFALL': { AC: { priceKwh: 13.50, freeMin: 240, overtimeRateMin: 2.00 }, DC: { priceKwh: 17.50, freeMin: 60, overtimeRateMin: 2.00 }, UFC: { priceKwh: 19.50, freeMin: 45, overtimeRateMin: 2.00 } },
      'SHELL': { AC: { priceKwh: 14.20, freeMin: 240, overtimeRateMin: 2.00 }, DC: { priceKwh: 18.50, freeMin: 60, overtimeRateMin: 2.50 }, UFC: { priceKwh: 20.50, freeMin: 45, overtimeRateMin: 2.50 } }
    }
  },
  {
    id: 'eon_drive',
    name: 'E.ON Drive CZ',
    provider: 'E.ON',
    icon: '🔴',
    color: '#d32f2f',
    description: 'Cenník E.ON Drive ČR. Výhodné na staniciach E.ON a roamingových partneroch.',
    isDefaultActive: true,
    enabled: true,
    isActive: true,
    onlineImplemented: true,
    unimplemented: false,
    statusNote: 'Online tarify E.ON Drive (Registrovaný / Standard / Premium)',
    availableTariffs: [
      { id: 'registered', name: 'Registrovaný (0 Kč/mes.)', monthlyFeeCzk: 0 },
      { id: 'standard', name: 'Standard (100 Kč/mes.)', monthlyFeeCzk: 100 },
      { id: 'premium', name: 'Premium (300 Kč/mes.)', monthlyFeeCzk: 300 }
    ],
    selectedTariff: 'registered',
    rates: {
      registered: {
        AC: { priceKwh: 10.50, freeMin: 480, overtimeRateMin: 2.00 },
        DC: { priceKwh: 13.50, freeMin: 90, overtimeRateMin: 2.00 },
        UFC: { priceKwh: 16.50, freeMin: 45, overtimeRateMin: 2.00 }
      },
      standard: {
        AC: { priceKwh: 9.50, freeMin: 480, overtimeRateMin: 2.00 },
        DC: { priceKwh: 12.50, freeMin: 90, overtimeRateMin: 2.00 },
        UFC: { priceKwh: 15.50, freeMin: 45, overtimeRateMin: 2.00 }
      },
      premium: {
        AC: { priceKwh: 7.90, freeMin: 480, overtimeRateMin: 2.00 },
        DC: { priceKwh: 10.90, freeMin: 90, overtimeRateMin: 2.00 },
        UFC: { priceKwh: 13.90, freeMin: 45, overtimeRateMin: 2.00 }
      }
    },
    roamingRatesCz: {
      'CEZ': { AC: { priceKwh: 13.50, freeMin: 480, overtimeRateMin: 2.00 }, DC: { priceKwh: 17.50, freeMin: 90, overtimeRateMin: 2.00 }, UFC: { priceKwh: 19.50, freeMin: 45, overtimeRateMin: 2.00 } },
      'PRE': { AC: { priceKwh: 12.50, freeMin: 180, overtimeRateMin: 1.00 }, DC: { priceKwh: 17.50, freeMin: 60, overtimeRateMin: 2.00 }, UFC: { priceKwh: 19.50, freeMin: 30, overtimeRateMin: 2.00 } }
    },
    roamingRatesEu: {
      AC: { priceKwh: 15.50, freeMin: 480, overtimeRateMin: 3.00 },
      DC: { priceKwh: 18.50, freeMin: 90, overtimeRateMin: 4.00 },
      UFC: { priceKwh: 21.50, freeMin: 45, overtimeRateMin: 4.00 }
    }
  },
  {
    id: 'zse_drive',
    name: 'ZSE Drive SK',
    provider: 'ZSE Drive',
    icon: '🟢',
    color: '#2e7d32',
    description: 'Najväčšia sieť na Slovensku s roamingom v ČR a celej Európe (zatiaľ neimplementované online – deaktivované).',
    isDefaultActive: false,
    enabled: false,
    isActive: false,
    onlineImplemented: false,
    unimplemented: true,
    statusNote: 'Online integrácia poskytovateľa zatiaľ nie je implementovaná.',
    availableTariffs: [
      { id: 'eco', name: 'ZSE Eco (0 €/mes.)', monthlyFeeCzk: 0 },
      { id: 'partner', name: 'ZSE Partner (9 €/mes. ~220 Kč)', monthlyFeeCzk: 220 }
    ],
    selectedTariff: 'eco',
    rates: {
      eco: {
        AC: { priceKwh: 9.80, freeMin: 180, overtimeRateMin: 1.00 },
        DC: { priceKwh: 14.80, freeMin: 90, overtimeRateMin: 2.00 },
        UFC: { priceKwh: 17.30, freeMin: 45, overtimeRateMin: 3.00 }
      },
      partner: {
        AC: { priceKwh: 7.30, freeMin: 180, overtimeRateMin: 1.00 },
        DC: { priceKwh: 12.30, freeMin: 90, overtimeRateMin: 2.00 },
        UFC: { priceKwh: 14.80, freeMin: 45, overtimeRateMin: 3.00 }
      }
    },
    roamingRatesCz: {
      'CEZ': { AC: { priceKwh: 12.50, freeMin: 180, overtimeRateMin: 1.50 }, DC: { priceKwh: 17.50, freeMin: 60, overtimeRateMin: 2.50 }, UFC: { priceKwh: 19.50, freeMin: 30, overtimeRateMin: 3.00 } },
      'PRE': { AC: { priceKwh: 12.50, freeMin: 180, overtimeRateMin: 1.50 }, DC: { priceKwh: 17.50, freeMin: 60, overtimeRateMin: 2.50 }, UFC: { priceKwh: 19.50, freeMin: 30, overtimeRateMin: 3.00 } }
    },
    roamingRatesEu: {
      AC: { priceKwh: 14.50, freeMin: 180, overtimeRateMin: 2.00 },
      DC: { priceKwh: 18.90, freeMin: 60, overtimeRateMin: 3.00 },
      UFC: { priceKwh: 21.90, freeMin: 30, overtimeRateMin: 3.00 }
    }
  },
  {
    id: 'lidl_plus',
    name: 'Lidl Plus / eCharge',
    provider: 'Schwarz / Lidl',
    icon: '🛒',
    color: '#0050aa',
    description: 'Oficiálny cenník a zľavové kupóny Lidl Plus (Schwarz eMobility SDK zistené z aplikácie).',
    isDefaultActive: false,
    enabled: false,
    isActive: false,
    onlineImplemented: false,
    unimplemented: true,
    statusNote: 'Vyžaduje prihlásenie používateľa v sekcii Účty.',
    availableTariffs: [
      { id: 'standard', name: 'Lidl Plus Štandard (0 Kč/mes.)', monthlyFeeCzk: 0 },
      { id: 'coupon_discount', name: 'Lidl Plus s kupónom (-20%)', monthlyFeeCzk: 0 }
    ],
    selectedTariff: 'standard',
    rates: {
      standard: {
        AC: { priceKwh: 7.00, freeMin: 60, overtimeRateMin: 2.00 },
        DC: { priceKwh: 10.00, freeMin: 45, overtimeRateMin: 2.00 },
        UFC: { priceKwh: 12.00, freeMin: 45, overtimeRateMin: 2.00 }
      },
      coupon_discount: {
        AC: { priceKwh: 5.60, freeMin: 60, overtimeRateMin: 2.00 },
        DC: { priceKwh: 8.00, freeMin: 45, overtimeRateMin: 2.00 },
        UFC: { priceKwh: 9.60, freeMin: 45, overtimeRateMin: 2.00 }
      }
    }
  },
  {
    id: 'oeamtc_epower',
    name: 'ÖAMTC ePower',
    provider: 'ÖAMTC',
    icon: '🟡',
    color: '#fbc02d',
    description: 'Rakúska sieť ÖAMTC ePower pre členov autoklubu so zvýhodnenými sadzbami.',
    isDefaultActive: false,
    enabled: false,
    isActive: false,
    onlineImplemented: false,
    unimplemented: true,
    statusNote: 'Vyžaduje prihlásenie používateľa v sekcii Účty.',
    availableTariffs: [
      { id: 'member', name: 'ÖAMTC Člen Klubu (0 €/mes.)', monthlyFeeCzk: 0 },
      { id: 'non_member', name: 'ÖAMTC Nečlen (0 €/mes.)', monthlyFeeCzk: 0 }
    ],
    selectedTariff: 'member',
    rates: {
      member: {
        AC: { priceKwh: 9.20, freeMin: 180, overtimeRateMin: 1.00 },
        DC: { priceKwh: 12.80, freeMin: 60, overtimeRateMin: 1.50 },
        UFC: { priceKwh: 14.80, freeMin: 45, overtimeRateMin: 2.00 }
      },
      non_member: {
        AC: { priceKwh: 11.50, freeMin: 120, overtimeRateMin: 1.50 },
        DC: { priceKwh: 15.50, freeMin: 45, overtimeRateMin: 2.00 },
        UFC: { priceKwh: 17.50, freeMin: 30, overtimeRateMin: 2.50 }
      }
    }
  },
  {
    id: 'enbw_mobility',
    name: 'EnBW mobility+',
    provider: 'EnBW',
    icon: '⚡',
    color: '#004b87',
    description: 'Oficiálny cenník EnBW mobility+ (Ladetarif S, M, L). EnBW HyperNetz pokrýva tisíce staníc v celej Európe vrátane ČEZ, PRE, E.ON a Ionity.',
    isDefaultActive: true,
    enabled: true,
    isActive: true,
    onlineImplemented: true,
    unimplemented: false,
    statusNote: 'Online tarify EnBW mobility+ (Ladetarif S / M / L)',
    availableTariffs: [
      { id: 'tarif_s', name: 'EnBW Ladetarif S (0 €/mes.)', monthlyFeeCzk: 0 },
      { id: 'tarif_m', name: 'EnBW Ladetarif M (5.99 €/mes.)', monthlyFeeCzk: 150 },
      { id: 'tarif_l', name: 'EnBW Ladetarif L (17.99 €/mes.)', monthlyFeeCzk: 450 }
    ],
    selectedTariff: 'tarif_s',
    rates: {
      tarif_s: {
        AC: { priceKwh: 14.75, freeMin: 240, overtimeRateMin: 2.50 },
        DC: { priceKwh: 14.75, freeMin: 45, overtimeRateMin: 2.50 },
        UFC: { priceKwh: 14.75, freeMin: 45, overtimeRateMin: 2.50 }
      },
      tarif_m: {
        AC: { priceKwh: 12.25, freeMin: 240, overtimeRateMin: 2.50 },
        DC: { priceKwh: 12.25, freeMin: 45, overtimeRateMin: 2.50 },
        UFC: { priceKwh: 12.25, freeMin: 45, overtimeRateMin: 2.50 }
      },
      tarif_l: {
        AC: { priceKwh: 9.75, freeMin: 240, overtimeRateMin: 2.50 },
        DC: { priceKwh: 9.75, freeMin: 45, overtimeRateMin: 2.50 },
        UFC: { priceKwh: 9.75, freeMin: 45, overtimeRateMin: 2.50 }
      }
    },
    roamingRatesCz: {
      'CEZ': { AC: { priceKwh: 19.75, freeMin: 240, overtimeRateMin: 2.50 }, DC: { priceKwh: 19.75, freeMin: 45, overtimeRateMin: 2.50 }, UFC: { priceKwh: 19.75, freeMin: 45, overtimeRateMin: 2.50 } },
      'PRE': { AC: { priceKwh: 19.75, freeMin: 240, overtimeRateMin: 2.50 }, DC: { priceKwh: 19.75, freeMin: 45, overtimeRateMin: 2.50 }, UFC: { priceKwh: 19.75, freeMin: 45, overtimeRateMin: 2.50 } },
      'EON': { AC: { priceKwh: 19.75, freeMin: 240, overtimeRateMin: 2.50 }, DC: { priceKwh: 19.75, freeMin: 45, overtimeRateMin: 2.50 }, UFC: { priceKwh: 19.75, freeMin: 45, overtimeRateMin: 2.50 } },
      'IONITY': { AC: { priceKwh: 22.25, freeMin: 60, overtimeRateMin: 2.50 }, DC: { priceKwh: 22.25, freeMin: 60, overtimeRateMin: 2.50 }, UFC: { priceKwh: 22.25, freeMin: 60, overtimeRateMin: 2.50 } }
    },
    roamingRatesEu: {
      AC: { priceKwh: 19.75, freeMin: 240, overtimeRateMin: 2.50 },
      DC: { priceKwh: 19.75, freeMin: 45, overtimeRateMin: 2.50 },
      UFC: { priceKwh: 19.75, freeMin: 45, overtimeRateMin: 2.50 }
    }
  },
  {
    id: 'tesla_supercharger',
    name: 'Tesla Supercharger',
    provider: 'Tesla',
    icon: '⚡',
    color: '#e82127',
    description: 'Oficiálny cenník Tesla Supercharger pre majiteľov Tesla vozidiel a predplatiteľov Supercharger členstva v sieti Tesla.',
    isDefaultActive: true,
    enabled: true,
    isActive: true,
    onlineImplemented: true,
    unimplemented: false,
    statusNote: 'Online tarify Tesla Supercharger (Tesla Majiteľ / Iné vozidlo)',
    availableTariffs: [
      { id: 'tesla_member', name: 'Tesla Majiteľ / Člen (8.90 Kč/kWh)', monthlyFeeCzk: 0 },
      { id: 'non_tesla', name: 'Iné vozidlo bez členstva (13.50 Kč/kWh)', monthlyFeeCzk: 0 }
    ],
    selectedTariff: 'tesla_member',
    rates: {
      tesla_member: {
        AC: { priceKwh: 8.90, freeMin: 60, overtimeRateMin: 10.00 },
        DC: { priceKwh: 8.90, freeMin: 45, overtimeRateMin: 10.00 },
        UFC: { priceKwh: 8.90, freeMin: 30, overtimeRateMin: 20.00 }
      },
      non_tesla: {
        AC: { priceKwh: 12.50, freeMin: 60, overtimeRateMin: 10.00 },
        DC: { priceKwh: 13.50, freeMin: 45, overtimeRateMin: 10.00 },
        UFC: { priceKwh: 14.50, freeMin: 30, overtimeRateMin: 20.00 }
      }
    }
  },
  {
    id: 'omv_emotion',
    name: 'OMV eMotion',
    provider: 'OMV',
    icon: '🔵',
    color: '#005b9f',
    description: 'Oficiálny cenník OMV eMotion (be.ENERGISED platforma od has-to-be). Sieť HPC a rýchlonabíjačiek OMV v Rakúsku, ČR a SR s roamingom.',
    isDefaultActive: true,
    enabled: true,
    isActive: true,
    onlineImplemented: true,
    unimplemented: false,
    statusNote: 'Online tarify OMV eMotion (Štandard / Direct Ad-Hoc / Business)',
    availableTariffs: [
      { id: 'standard', name: 'OMV eMotion Štandard (0 Kč / 0 € mes.)', monthlyFeeCzk: 0 },
      { id: 'ad_hoc', name: 'OMV eMotion Direct / Ad-hoc (bez registrácie)', monthlyFeeCzk: 0 },
      { id: 'business', name: 'OMV eMotion Firemný / Business (150 Kč/mes.)', monthlyFeeCzk: 150 }
    ],
    selectedTariff: 'standard',
    rates: {
      standard: {
        AC: { priceKwh: 11.90, freeMin: 240, overtimeRateMin: 2.50 },
        DC: { priceKwh: 16.90, freeMin: 90, overtimeRateMin: 5.00 },
        UFC: { priceKwh: 19.90, freeMin: 60, overtimeRateMin: 5.00 }
      },
      ad_hoc: {
        AC: { priceKwh: 13.90, freeMin: 240, overtimeRateMin: 3.00 },
        DC: { priceKwh: 18.90, freeMin: 90, overtimeRateMin: 6.00 },
        UFC: { priceKwh: 21.90, freeMin: 60, overtimeRateMin: 6.00 }
      },
      business: {
        AC: { priceKwh: 10.90, freeMin: 240, overtimeRateMin: 2.00 },
        DC: { priceKwh: 15.40, freeMin: 90, overtimeRateMin: 4.00 },
        UFC: { priceKwh: 17.90, freeMin: 60, overtimeRateMin: 4.00 }
      }
    },
    roamingRatesCz: {
      'CEZ': { AC: { priceKwh: 12.90, freeMin: 240, overtimeRateMin: 2.50 }, DC: { priceKwh: 17.90, freeMin: 90, overtimeRateMin: 5.00 }, UFC: { priceKwh: 20.90, freeMin: 60, overtimeRateMin: 5.00 } },
      'PRE': { AC: { priceKwh: 12.90, freeMin: 240, overtimeRateMin: 2.50 }, DC: { priceKwh: 17.90, freeMin: 90, overtimeRateMin: 5.00 }, UFC: { priceKwh: 20.90, freeMin: 60, overtimeRateMin: 5.00 } },
      'EON': { AC: { priceKwh: 12.90, freeMin: 240, overtimeRateMin: 2.50 }, DC: { priceKwh: 17.90, freeMin: 90, overtimeRateMin: 5.00 }, UFC: { priceKwh: 20.90, freeMin: 60, overtimeRateMin: 5.00 } },
      'IONITY': { AC: { priceKwh: 23.90, freeMin: 60, overtimeRateMin: 3.00 }, DC: { priceKwh: 23.90, freeMin: 60, overtimeRateMin: 3.00 }, UFC: { priceKwh: 23.90, freeMin: 60, overtimeRateMin: 3.00 } }
    },
    roamingRatesEu: {
      AC: { priceKwh: 14.50, freeMin: 240, overtimeRateMin: 2.50 },
      DC: { priceKwh: 18.50, freeMin: 90, overtimeRateMin: 5.00 },
      UFC: { priceKwh: 21.50, freeMin: 60, overtimeRateMin: 5.00 }
    }
  }
];

// In-memory active user cards
let userCards = null;
let lastCardsFileMtime = 0;

function normalizeCardProperties(c) {
  if (!c) return c;
  if (!c.tariffs && c.availableTariffs) c.tariffs = c.availableTariffs;
  if (!c.availableTariffs && c.tariffs) c.availableTariffs = c.tariffs;
  if (c.activeTariffId == null && c.selectedTariff) c.activeTariffId = c.selectedTariff;
  if (c.selectedTariff == null && c.activeTariffId) c.selectedTariff = c.activeTariffId;

  // Enforce online-implemented rule: only providers implemented online may be active
  if (c.onlineImplemented === false || c.unimplemented === true) {
    c.onlineImplemented = false;
    c.unimplemented = true;
    c.isActive = false;
    c.enabled = false;
    c.isDefaultActive = false;
  } else {
    if (c.isActive == null) c.isActive = c.enabled !== false && c.isDefaultActive !== false;
    if (c.enabled == null) c.enabled = c.isActive !== false;
    if (c.isDefaultActive == null) c.isDefaultActive = c.isActive !== false;
  }

  const tList = c.tariffs || c.availableTariffs || [];
  const found = tList.find(t => t.id === (c.selectedTariff || c.activeTariffId));
  c.activeTariffName = found ? found.name : (tList[0]?.name || '');
  return c;
}

function loadUserCards(force = false) {
  let fileMtime = 0;
  try {
    if (fs.existsSync(USER_CARDS_FILE)) {
      fileMtime = fs.statSync(USER_CARDS_FILE).mtimeMs;
    }
  } catch (_) {}

  if (userCards && !force && fileMtime && fileMtime <= lastCardsFileMtime) {
    for (const card of userCards) {
      const builtin = BUILT_IN_CARDS.find(b => b.id === card.id);
      try {
        const personal = getPersonalDiscount(card.id);
        if (personal && personal.connected) {
          card.onlineImplemented = true;
          card.unimplemented = false;
          card.isActive = true;
          card.enabled = true;
          card.isDefaultActive = true;
          card.hasUserLogin = true;
          card.userEmail = personal.username;
          if (personal.tariffId) {
            card.selectedTariff = personal.tariffId;
            card.activeTariffId = personal.tariffId;
          }
          card.discountPercent = personal.discountPercent || 0;
          card.statusNote = `Prihlásený účet: ${personal.username} (${personal.tariffName || ''})`;
          continue;
        }
      } catch (_) {}

      if (builtin && builtin.onlineImplemented === true) {
        card.onlineImplemented = true;
        card.unimplemented = false;
        if (builtin.isDefaultActive && (card.statusNote === 'Online integrácia poskytovateľa zatiaľ nie je implementovaná.' || !card.statusNote)) {
          card.isActive = true;
          card.enabled = true;
          card.isDefaultActive = true;
          card.statusNote = builtin.statusNote;
        }
        if (builtin.rates && (!card.rates || !card.rates.premium)) {
          card.rates = builtin.rates;
          card.availableTariffs = builtin.availableTariffs;
        }
        if (builtin.networkOverrides) {
          card.networkOverrides = Object.assign({}, builtin.networkOverrides, card.networkOverrides);
        }
      }
    }
    userCards.forEach(normalizeCardProperties);
    return userCards;
  }

  lastCardsFileMtime = fileMtime;

  if (fs.existsSync(USER_CARDS_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(USER_CARDS_FILE, 'utf8'));
      if (Array.isArray(parsed) && parsed.length > 0) {
        userCards = parsed;
        // Ensure any missing BUILT_IN_CARDS are appended
        for (const b of BUILT_IN_CARDS) {
          if (!userCards.some(c => c.id === b.id)) {
            userCards.push(JSON.parse(JSON.stringify(b)));
          }
        }
        // Synchronize onlineImplemented flags from BUILT_IN_CARDS and provider logins
        for (const card of userCards) {
          const builtin = BUILT_IN_CARDS.find(b => b.id === card.id);
          try {
            const personal = getPersonalDiscount(card.id);
            if (personal && personal.connected) {
              card.onlineImplemented = true;
              card.unimplemented = false;
              card.isActive = true;
              card.enabled = true;
              card.isDefaultActive = true;
              card.hasUserLogin = true;
              card.userEmail = personal.username;
              if (personal.tariffId) {
                card.selectedTariff = personal.tariffId;
                card.activeTariffId = personal.tariffId;
              }
              card.discountPercent = personal.discountPercent || 0;
              card.statusNote = `Prihlásený účet: ${personal.username} (${personal.tariffName || ''})`;
              if (builtin && builtin.rates) {
                card.rates = builtin.rates;
                card.availableTariffs = builtin.availableTariffs;
              }
              continue;
            }
          } catch (_) {}

          if (builtin) {
            if (builtin.onlineImplemented === false) {
              card.onlineImplemented = false;
              card.unimplemented = true;
              card.isActive = false;
              card.enabled = false;
              card.isDefaultActive = false;
              card.statusNote = builtin.statusNote;
              card.hasUserLogin = false;
            } else if (builtin.onlineImplemented === true) {
              card.onlineImplemented = true;
              card.unimplemented = false;
              if (builtin.isDefaultActive && (card.statusNote === 'Online integrácia poskytovateľa zatiaľ nie je implementovaná.' || !card.statusNote)) {
                card.isActive = true;
                card.enabled = true;
                card.isDefaultActive = true;
                card.statusNote = builtin.statusNote;
              }
            }
            if (builtin.rates) {
              card.rates = builtin.rates;
              card.availableTariffs = builtin.availableTariffs;
            }
            if (builtin.networkOverrides) {
              card.networkOverrides = Object.assign({}, builtin.networkOverrides, card.networkOverrides);
            }
          }
        }
        userCards.forEach(normalizeCardProperties);
        saveUserCards();
        return userCards;
      }
    } catch (_) {}
  }

  // Initial deep clone of built-in cards
  userCards = JSON.parse(JSON.stringify(BUILT_IN_CARDS));
  userCards.forEach(normalizeCardProperties);
  saveUserCards();
  return userCards;
}

function saveUserCards() {
  try {
    const dir = path.dirname(USER_CARDS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(USER_CARDS_FILE, JSON.stringify(userCards, null, 2), 'utf8');
    try {
      lastCardsFileMtime = fs.statSync(USER_CARDS_FILE).mtimeMs;
    } catch (_) {}
  } catch (_) {}
}

/**
 * Resolves standard operator family from station metadata or connector IDs.
 */
function resolveStationFamily(station = {}) {
  const op = String(station.operator || station.network || station.name || '').toLowerCase();
  const ctry = String(station.country || '').toUpperCase();
  
  // Check ports or EVSE IDs
  let evsePrefix = '';
  if (Array.isArray(station.ports)) {
    for (const p of station.ports) {
      if (p.id) {
        const m = String(p.id).match(/([A-Z]{2}\*[A-Z0-9]+)/i);
        if (m) {
          evsePrefix = m[1].toUpperCase();
          break;
        }
      }
    }
  }

  if (op.includes('čez') || op.includes('cez') || op.includes('futurego') || evsePrefix.startsWith('CZ*CEZ')) return { family: 'CEZ', isHomeCz: ctry === 'CZ' };
  if (op.includes('pre') || op.includes('pražská') || op.includes('prazska') || evsePrefix.startsWith('CZ*PRE')) return { family: 'PRE', isHomeCz: ctry === 'CZ' };
  if (op.includes('e.on') || op.includes('eon') || evsePrefix.startsWith('CZ*EON') || evsePrefix.startsWith('CZ*UFC') || evsePrefix.startsWith('DE*EON')) return { family: 'EON', isHomeCz: ctry === 'CZ' };
  if (op.includes('ionity') || evsePrefix.startsWith('CZ*IOY') || evsePrefix.startsWith('DE*IOY')) return { family: 'IONITY', isHomeCz: ctry === 'CZ' };
  if (op.includes('lidl') || op.includes('kaufland') || evsePrefix.startsWith('CZ*LDL') || evsePrefix.startsWith('DE*LDL')) return { family: 'LIDL', isHomeCz: ctry === 'CZ' };
  if (op.includes('öamtc') || op.includes('oeamtc') || evsePrefix.startsWith('AT*OEA')) return { family: 'OEAMTC', isHomeCz: false };
  if (op.includes('enbw') || evsePrefix.startsWith('DE*EBW') || evsePrefix.startsWith('DE*ENB')) return { family: 'ENBW', isHomeCz: false };
  if (op.includes('allego') || evsePrefix.startsWith('DE*ALL') || evsePrefix.startsWith('NL*ALL')) return { family: 'ALLEGO', isHomeCz: false };
  if (op.includes('fastned') || evsePrefix.startsWith('DE*FST') || evsePrefix.startsWith('NL*FST')) return { family: 'FASTNED', isHomeCz: false };
  if (op.includes('totalenergies') || op.includes('total energies') || op.includes('total') || evsePrefix.startsWith('DE*TOT') || evsePrefix.startsWith('FR*TOT')) return { family: 'TOTALENERGIES', isHomeCz: false };
  if (op.includes('aral') || evsePrefix.startsWith('DE*APA')) return { family: 'ARAL_PULSE', isHomeCz: false };
  if (op.includes('ewe go') || op.includes('ewe-go') || op.includes('ewego') || evsePrefix.startsWith('DE*EWE')) return { family: 'EWE_GO', isHomeCz: false };
  if (op.includes('berliner stadtwerke') || op.includes('stadtwerke') || evsePrefix.startsWith('DE*BST') || evsePrefix.startsWith('DE*BWS')) return { family: 'STADTWERKE', isHomeCz: false };
  if (op.includes('vattenfall') || evsePrefix.startsWith('DE*VAT') || evsePrefix.startsWith('DE*VF')) return { family: 'VATTENFALL', isHomeCz: false };
  if (op.includes('shell') || evsePrefix.startsWith('CZ*TNM') || evsePrefix.startsWith('DE*TNM')) return { family: 'SHELL', isHomeCz: ctry === 'CZ' };
  if (op.includes('orlen') || evsePrefix.startsWith('CZ*ORL') || evsePrefix.startsWith('DE*ORL')) return { family: 'ORLEN', isHomeCz: ctry === 'CZ' };
  if (op.includes('innogy') || evsePrefix.startsWith('CZ*INN') || evsePrefix.startsWith('DE*INN')) return { family: 'INNOGY', isHomeCz: ctry === 'CZ' };
  if (op.includes('chargee') || evsePrefix.startsWith('CZ*777') || evsePrefix.startsWith('CZ*TBR')) return { family: 'CHARGEE', isHomeCz: ctry === 'CZ' };
  if (op.includes('eurocharge') || evsePrefix.startsWith('CZ*EUC')) return { family: 'EUROCHARGE', isHomeCz: ctry === 'CZ' };
  if (op.includes('tesla') || evsePrefix.includes('TSL')) return { family: 'TESLA', isHomeCz: ctry === 'CZ' };
  if (op.includes('omv') || op.includes('emotion') || op.includes('hastobe') || op.includes('has-to-be') || evsePrefix.startsWith('AT*OMV') || evsePrefix.startsWith('CZ*OMV') || evsePrefix.startsWith('SK*OMV')) return { family: 'OMV', isHomeCz: ctry === 'CZ' };
  if (op.includes('zse') || evsePrefix.startsWith('SK*ZSE')) return { family: 'ZSE', isHomeCz: false };
  if (op.includes('greenway') || evsePrefix.startsWith('SK*GWY')) return { family: 'GREENWAY', isHomeCz: false };

  return { family: 'OTHER', isHomeCz: ctry === 'CZ' };
}

/**
 * Calculates rate structure for a specific card on a given station and connector technology (AC, DC, UFC).
 */
function resolveCardRate(card, station, tech = 'AC') {
  const { family, isHomeCz } = resolveStationFamily(station);
  const tariffId = card.selectedTariff || (card.availableTariffs && card.availableTariffs[0]?.id) || 'default';
  const ctry = String(station.country || 'CZ').toUpperCase();
  const op = String(station.operator || station.network || '').toLowerCase();
  const stationName = String(station.name || '').toLowerCase();

  // 1. ČEZ FutureGo Card
  if (card.id === 'cez_futurego') {
    if (family === 'CEZ') {
      const tRates = card.rates[tariffId] || card.rates.basic;
      return { rate: tRates[tech] || tRates.AC, networkType: 'Domáca sieť ČEZ', isRoaming: false };
    }
    if (ctry === 'CZ' && card.roamingRatesCz && card.roamingRatesCz[family]) {
      const ro = card.roamingRatesCz[family];
      return { rate: ro[tech] || ro.AC, networkType: `Roaming partner ČR (${family})`, isRoaming: true };
    }
    if (ctry !== 'CZ' && card.roamingRatesEu) {
      return { rate: card.roamingRatesEu[tech] || card.roamingRatesEu.AC, networkType: 'Zahraničný roaming ČEZ', isRoaming: true };
    }
    // Fallback standard CZ roaming
    const defRo = card.roamingRatesCz['EON'];
    return { rate: defRo[tech] || defRo.AC, networkType: 'Roaming ČR (ostatní)', isRoaming: true };
  }

  // 2. PRE POINT Card
  if (card.id === 'pre_point') {
    if (family === 'PRE') {
      const tRates = card.rates[tariffId] || card.rates.silver;
      return { rate: tRates[tech] || tRates.AC, networkType: 'Domáca sieť PRE POINT', isRoaming: false };
    }
    if (ctry === 'CZ' && card.roamingRatesCz && card.roamingRatesCz[family]) {
      const ro = card.roamingRatesCz[family];
      return { rate: ro[tech] || ro.AC, networkType: `Roaming partner ČR (${family})`, isRoaming: true };
    }
    if (ctry !== 'CZ' && card.roamingRatesEu) {
      return { rate: card.roamingRatesEu[tech] || card.roamingRatesEu.AC, networkType: 'Zahraničný roaming PRE', isRoaming: true };
    }
    // Fallback standard roaming
    const defRo = card.roamingRatesCz['CEZ'];
    return { rate: defRo[tech] || defRo.AC, networkType: 'Roaming ČR (ostatní)', isRoaming: true };
  }

  // 3. Octopus Electroverse (Verified partner networks & international roaming)
  if (card.id === 'octopus_electroverse' || card.id === 'electroverse') {
    if (card.networkOverrides && card.networkOverrides[family]) {
      const ov = card.networkOverrides[family];
      return {
        rate: ov[tech] || ov.AC,
        networkType: `Electroverse Partner (${family})`,
        isRoaming: true,
        isSupported: true
      };
    }
    // Electroverse widespread roaming in Germany, Austria and EU
    if (ctry === 'DE' || ctry === 'AT' || ctry === 'NL' || ctry === 'FR' || (ctry && ctry !== 'CZ')) {
      const defRates = (card.rates && card.rates[tariffId]) || (card.rates && card.rates.standard) || {
        AC: { priceKwh: 13.50, freeMin: 240, overtimeRateMin: 2.00 },
        DC: { priceKwh: 17.50, freeMin: 60, overtimeRateMin: 2.50 },
        UFC: { priceKwh: 19.50, freeMin: 45, overtimeRateMin: 2.50 }
      };
      return {
        rate: defRates[tech] || defRates.AC,
        networkType: `Electroverse Roaming (${ctry || 'EÚ'})`,
        isRoaming: true,
        isSupported: true
      };
    }
    // Strictly require verified network partnership in CZ
    const networkName = station.operator || station.network || family || 'Neznáma sieť';
    return {
      rate: null,
      networkType: 'Neakceptovaná karta',
      isRoaming: true,
      isSupported: false,
      unsupportedReason: `Karta Octopus Electroverse nemá overené roamingové partnerstvo pre sieť ${networkName}.`
    };
  }

  // 4. E.ON Drive
  if (card.id === 'eon_drive') {
    if (family === 'EON') {
      const tRates = card.rates[tariffId] || card.rates.registered;
      return { rate: tRates[tech] || tRates.AC, networkType: 'Domáca sieť E.ON Drive', isRoaming: false };
    }
    if (ctry === 'CZ' && card.roamingRatesCz && card.roamingRatesCz[family]) {
      const ro = card.roamingRatesCz[family];
      return { rate: ro[tech] || ro.AC, networkType: `Roaming partner ČR (${family})`, isRoaming: true };
    }
    return { rate: card.roamingRatesEu[tech] || card.roamingRatesEu.AC, networkType: 'Roaming E.ON', isRoaming: true };
  }

  // 5. ZSE Drive
  if (card.id === 'zse_drive') {
    if (family === 'ZSE') {
      const tRates = card.rates[tariffId] || card.rates.eco;
      return { rate: tRates[tech] || tRates.AC, networkType: 'Domáca sieť ZSE Drive', isRoaming: false };
    }
    if (card.roamingRatesCz && card.roamingRatesCz[family]) {
      const ro = card.roamingRatesCz[family];
      return { rate: ro[tech] || ro.AC, networkType: `Roaming ČR (${family})`, isRoaming: true };
    }
    return { rate: card.roamingRatesEu[tech] || card.roamingRatesEu.AC, networkType: 'Roaming ZSE Drive', isRoaming: true };
  }

  // 6. Lidl Plus (Schwarz eMobility SDK - Strictly proprietary network: ONLY Lidl & Kaufland stores)
  if (card.id === 'lidl_plus') {
    const isLidlStation = family === 'LIDL' || op.includes('lidl') || op.includes('kaufland') || stationName.includes('lidl') || stationName.includes('kaufland');
    if (isLidlStation) {
      const tRates = card.rates[tariffId] || card.rates.standard;
      return {
        rate: tRates[tech] || tRates.AC,
        networkType: 'Domáca sieť Lidl Plus',
        isRoaming: false,
        isSupported: true
      };
    }
    // Lidl Plus has NO roaming agreements with E.ON, PRE, ČEZ, etc. It is not accepted on third-party networks.
    const networkName = station.operator || station.network || family || 'E.ON';
    return {
      rate: null,
      networkType: 'Neakceptovaná karta',
      isRoaming: true,
      isSupported: false,
      unsupportedReason: `Karta Lidl Plus nepodporuje roaming na sieti ${networkName}. V aplikácii Lidl Plus nie je táto stanica dostupná (funguje výhradne na nabíjačkách predajní Lidl a Kaufland).`
    };
  }

  // 7. ÖAMTC ePower (Austrian Automobile Club - Primarily Austria & Austrian partner network)
  if (card.id === 'oeamtc_epower') {
    const isOeamtcStation = family === 'OEAMTC' || (ctry === 'AT' && (op.includes('öamtc') || op.includes('oeamtc') || op.includes('smatrics')));
    if (isOeamtcStation) {
      const tRates = card.rates[tariffId] || card.rates.member;
      return {
        rate: tRates[tech] || tRates.AC,
        networkType: 'ÖAMTC ePower (Rakúsko)',
        isRoaming: false,
        isSupported: true
      };
    }
    // ÖAMTC has no direct roaming in CZ on E.ON / PRE / ČEZ
    const networkName = station.operator || station.network || family || 'E.ON';
    return {
      rate: null,
      networkType: 'Neakceptovaná karta',
      isRoaming: true,
      isSupported: false,
      unsupportedReason: `Karta ÖAMTC ePower neposkytuje roaming v ČR na sieti ${networkName}. Karta je určená pre Rakúsko.`
    };
  }

  // 8. EnBW mobility+ Card
  if (card.id === 'enbw_mobility') {
    const tRates = (card.rates && card.rates[tariffId]) || (card.rates && card.rates.tarif_s) || {};
    if (family === 'ENBW') {
      return {
        rate: tRates[tech] || tRates.AC || { priceKwh: 14.75, freeMin: 240, overtimeRateMin: 2.50 },
        networkType: 'Domáca sieť EnBW',
        isRoaming: false,
        isSupported: true
      };
    }
    const baseRoaming = tariffId === 'tarif_l' ? 16.25 : (tariffId === 'tarif_m' ? 17.25 : 19.75);
    const roRate = (card.roamingRatesCz && card.roamingRatesCz[family]) || card.roamingRatesEu;
    let rateObj = roRate ? (roRate[tech] || roRate.AC) : { priceKwh: baseRoaming, freeMin: tech === 'AC' ? 240 : 45, overtimeRateMin: 2.50 };
    if (tariffId !== 'tarif_s' && family !== 'IONITY') {
      rateObj = { ...rateObj, priceKwh: baseRoaming };
    }
    return {
      rate: rateObj,
      networkType: family !== 'OTHER' ? `EnBW Roaming Partner (${family})` : 'EnBW Roaming (ostatní)',
      isRoaming: true,
      isSupported: true
    };
  }

  // 9. Tesla Supercharger (Exclusive native pricing for Tesla drivers & Supercharger membership)
  if (card.id === 'tesla_supercharger') {
    const isTeslaStation = family === 'TESLA' || op.includes('tesla') || op.includes('supercharger') || stationName.includes('tesla') || stationName.includes('supercharger');
    if (isTeslaStation) {
      const tRates = (card.rates && card.rates[tariffId]) || (card.rates && card.rates.tesla_member) || {
        AC: { priceKwh: 8.90, freeMin: 60, overtimeRateMin: 10.00 },
        DC: { priceKwh: 8.90, freeMin: 45, overtimeRateMin: 10.00 },
        UFC: { priceKwh: 8.90, freeMin: 30, overtimeRateMin: 20.00 }
      };
      return {
        rate: tRates[tech] || tRates.UFC || tRates.DC || tRates.AC,
        networkType: 'Domáca sieť Tesla Supercharger',
        isRoaming: false,
        isSupported: true
      };
    }
    const networkName = station.operator || station.network || family || 'Iný operátor';
    return {
      rate: null,
      networkType: 'Neakceptovaná karta',
      isRoaming: true,
      isSupported: false,
      unsupportedReason: `Cenník Tesla Supercharger platí výhradne na staniciach siete Tesla (Supercharger & Destination Charging), nie na sieti ${networkName}.`
    };
  }

  // 10. OMV eMotion Card
  if (card.id === 'omv_emotion') {
    if (family === 'OMV') {
      const tRates = (card.rates && card.rates[tariffId]) || (card.rates && card.rates.standard) || {};
      return {
        rate: tRates[tech] || tRates.UFC || tRates.DC || tRates.AC || { priceKwh: 16.90, freeMin: tech === 'AC' ? 240 : (tech === 'DC' ? 90 : 60), overtimeRateMin: tech === 'AC' ? 2.50 : 5.00 },
        networkType: 'Domáca sieť OMV eMotion',
        isRoaming: false,
        isSupported: true
      };
    }
    if (ctry === 'CZ' && card.roamingRatesCz && card.roamingRatesCz[family]) {
      const ro = card.roamingRatesCz[family];
      return { rate: ro[tech] || ro.AC, networkType: `Roaming partner ČR (${family})`, isRoaming: true, isSupported: true };
    }
    if (card.roamingRatesEu) {
      return { rate: card.roamingRatesEu[tech] || card.roamingRatesEu.AC, networkType: 'Roaming OMV eMotion', isRoaming: true, isSupported: true };
    }
    const defRo = (card.roamingRatesCz && card.roamingRatesCz['EON']) || { priceKwh: 18.50, freeMin: tech === 'AC' ? 240 : 90, overtimeRateMin: 5.00 };
    return { rate: defRo[tech] || defRo.AC || defRo, networkType: 'Roaming partner OMV', isRoaming: true, isSupported: true };
  }

  // 6. Custom User Card
  if (card.customRates) {
    const cr = card.customRates[tech] || card.customRates.AC || { priceKwh: 12.0, freeMin: 60, overtimeRateMin: 1.5 };
    return { rate: cr, networkType: 'Vlastná používateľská karta', isRoaming: false };
  }

  // Default fallback
  return {
    rate: { priceKwh: 12.50, freeMin: 60, overtimeRateMin: 2.00 },
    networkType: 'Štandardný roaming',
    isRoaming: true
  };
}

/**
 * Calculates total session cost for a specific card on a station.
 */
function calculateSessionCost(card, station, sessionParams = {}) {
  const kwh = Math.max(Number(sessionParams.kwh) || 30, 1);
  const tech = String(sessionParams.technology || sessionParams.tech || 'DC').toUpperCase();
  const durationMin = Math.max(
    Number(sessionParams.durationMin != null ? sessionParams.durationMin : sessionParams.minutes) ||
      (tech === 'UFC' ? 25 : (tech === 'DC' ? 45 : 60)),
    1
  );
  const targetCurrency = String(sessionParams.targetCurrency || sessionParams.currency || 'CZK').toUpperCase();

  const rateResult = resolveCardRate(card, station, tech);
  const { rate, networkType, isRoaming } = rateResult;
  const isSupported = rateResult.isSupported !== false && rate !== null;

  let personal = null;
  try {
    personal = getPersonalDiscount(card.id);
  } catch (_) {}

  const hasUserLogin = Boolean((personal && personal.connected) || card.hasUserLogin);
  const discountPercent = Number(personal?.discountPercent || card.discountPercent || 0);

  const tariffObj = (card.availableTariffs || []).find(t => t.id === card.selectedTariff);
  const tariffName = tariffObj ? tariffObj.name : (card.selectedTariff || 'Štandard');

  if (!isSupported) {
    return {
      cardId: card.id,
      cardName: card.name,
      provider: card.provider,
      icon: card.icon || '💳',
      color: card.color || '#1976d2',
      tariffId: card.selectedTariff,
      tariffName,
      hasUserLogin,
      isPersonalPrice: hasUserLogin,
      userEmail: personal?.username || card.userEmail || '',
      discountPercent,
      discountAmountCzk: 0,
      personalTariffName: personal?.tariffName || tariffName,
      networkType,
      isRoaming,
      isSupported: false,
      unsupportedReason: rateResult.unsupportedReason || 'Karta na tejto stanici nie je akceptovaná',
      technology: tech,
      kwh,
      durationMin,
      priceKwhCzk: 0,
      priceKwhTarget: 0,
      rateKwh: 0,
      rateKwhTarget: 0,
      rateKwhConverted: 0,
      energyCostCzk: 0,
      overtimeCostCzk: 0,
      freeMin: 0,
      freeMinutes: 0,
      billableMinutes: 0,
      billableOvertimeMin: 0,
      idleCostConverted: 0,
      overtimeRateMin: 0,
      totalCzk: null,
      totalPrice: null,
      totalCostConverted: null,
      totalCostNative: null,
      currency: targetCurrency,
      originalCurrency: 'CZK',
      monthlyFeeCzk: tariffObj ? tariffObj.monthlyFeeCzk : 0
    };
  }

  let priceKwh = Number(rate.priceKwh) || 10.0;
  const freeMin = Number(rate.freeMin) || 60;
  const overtimeRateMin = Number(rate.overtimeRateMin) || 0;

  let discountAmountCzk = 0;
  if (discountPercent > 0) {
    discountAmountCzk = Number((priceKwh * (discountPercent / 100)).toFixed(2));
    priceKwh = Math.max(0, Number((priceKwh - discountAmountCzk).toFixed(2)));
  }

  // Energy cost
  const energyCostCzk = kwh * priceKwh;

  // Overtime / parking fee after free minutes
  const billableOvertimeMin = Math.max(0, durationMin - freeMin);
  const overtimeCostCzk = billableOvertimeMin * overtimeRateMin;

  const totalCzk = energyCostCzk + overtimeCostCzk;
  const totalConverted = convertCurrencyViaCnb(totalCzk, 'CZK', targetCurrency);
  const priceKwhConverted = convertCurrencyViaCnb(priceKwh, 'CZK', targetCurrency);
  const overtimeCostConverted = convertCurrencyViaCnb(overtimeCostCzk, 'CZK', targetCurrency);

  return {
    cardId: card.id,
    cardName: card.name,
    provider: card.provider,
    icon: card.icon || '💳',
    color: card.color || '#1976d2',
    tariffId: card.selectedTariff,
    tariffName,
    hasUserLogin,
    isPersonalPrice: hasUserLogin,
    userEmail: personal?.username || card.userEmail || '',
    discountPercent,
    discountAmountCzk,
    personalTariffName: personal?.tariffName || tariffName,
    networkType,
    isRoaming,
    isSupported: true,
    technology: tech,
    kwh,
    durationMin,
    priceKwhCzk: Number(priceKwh.toFixed(2)),
    priceKwhTarget: Number(priceKwhConverted.toFixed(2)),
    rateKwh: Number(priceKwh.toFixed(2)),
    rateKwhTarget: Number(priceKwhConverted.toFixed(2)),
    rateKwhConverted: Number(priceKwhConverted.toFixed(2)),
    energyCostCzk: Number(energyCostCzk.toFixed(2)),
    overtimeCostCzk: Number(overtimeCostCzk.toFixed(2)),
    freeMin,
    freeMinutes: freeMin,
    billableMinutes: billableOvertimeMin,
    billableOvertimeMin,
    idleCostConverted: Number(overtimeCostConverted.toFixed(2)),
    overtimeRateMin,
    totalCzk: Number(totalCzk.toFixed(2)),
    totalPrice: Number(totalConverted.toFixed(2)),
    totalCostConverted: Number(totalConverted.toFixed(2)),
    totalCostNative: Number(totalCzk.toFixed(2)),
    currency: targetCurrency,
    originalCurrency: 'CZK',
    monthlyFeeCzk: tariffObj ? tariffObj.monthlyFeeCzk : 0
  };
}

/**
 * Resolves the effective charging technology (AC, DC, UFC) taking into account:
 * 1. Station physical maximum power (maxPowerKw)
 * 2. Station connector technologies and ports
 * 3. User requested technology preference (AUTO, AC, DC, UFC)
 */
function resolveEffectiveStationTechnology(station, requestedTech = 'AUTO') {
  const req = String(requestedTech || 'AUTO').trim().toUpperCase();
  const maxP = Number(station?.maxPowerKw) || 0;
  const techs = Array.isArray(station?.technologies) ? station.technologies.map(t => String(t).toUpperCase()) : [];
  const ports = Array.isArray(station?.ports) ? station.ports : [];
  const hasPorts = ports.length > 0;

  // Identify available hardware from ports, explicit technologies, or power ratings
  let hasUfc = false;
  let hasDc = false;
  let hasAc = false;

  if (hasPorts) {
    hasUfc = ports.some(p => {
      const t = String(p.technology || '').toUpperCase();
      const kw = Number(p.powerKw) || 0;
      return t === 'UFC' || (t === 'DC' && kw >= 150);
    });
    hasDc = ports.some(p => {
      const t = String(p.technology || '').toUpperCase();
      const kw = Number(p.powerKw) || 0;
      return t === 'DC' || (t !== 'AC' && kw >= 40 && kw < 150);
    });
    hasAc = ports.some(p => {
      const t = String(p.technology || '').toUpperCase();
      const kw = Number(p.powerKw) || 0;
      return t === 'AC' || (t !== 'DC' && t !== 'UFC' && kw <= 43);
    });
  } else if (techs.length > 0) {
    hasUfc = techs.includes('UFC') || (techs.includes('DC') && maxP >= 150);
    hasDc = (techs.includes('DC') && maxP < 150) || (techs.includes('DC') && maxP === 0);
    hasAc = techs.includes('AC');
  } else {
    // Pure power fallback when no port or tech metadata exists
    if (maxP >= 150) {
      hasUfc = true;
      hasDc = true;
      hasAc = true;
    } else if (maxP >= 50) {
      hasDc = true;
      hasAc = true;
    } else {
      hasAc = true;
    }
  }

  // Safety Clamp 1: If all ports have technology AC, station has NO DC/UFC capability
  if (hasPorts && ports.every(p => String(p.technology || '').toUpperCase() === 'AC')) {
    hasDc = false;
    hasUfc = false;
    hasAc = true;
  }

  // Safety Clamp 2: If technologies array is defined and contains only AC, station has NO DC/UFC capability
  if (techs.length > 0 && techs.every(t => t === 'AC')) {
    hasDc = false;
    hasUfc = false;
    hasAc = true;
  }

  // Safety Clamp 3: If maxPowerKw <= 22 and there are no explicit DC/UFC ports or technologies, it is strictly AC
  const hasExplicitDc = (hasPorts && ports.some(p => {
    const t = String(p.technology || '').toUpperCase();
    return t === 'DC' || t === 'UFC';
  })) || techs.includes('DC') || techs.includes('UFC');

  if (maxP > 0 && maxP <= 22 && !hasExplicitDc) {
    hasDc = false;
    hasUfc = false;
    hasAc = true;
  }

  // Safety Clamp 4: Multi-socket AC pedestals (e.g. 2x 22 kW = 44 kW, or 2x 11 kW = 22 kW) without explicit DC ports
  if (maxP > 0 && maxP <= 44 && !hasExplicitDc) {
    hasDc = false;
    hasUfc = false;
    hasAc = true;
  }

  // Fallback if somehow nothing was flagged
  if (!hasAc && !hasDc && !hasUfc) {
    hasAc = true;
  }

  // Resolve according to user requested preference
  if (req === 'AUTO' || req === 'ALL' || !req) {
    if (hasUfc) return 'UFC';
    if (hasDc) return 'DC';
    return 'AC';
  }

  if (req === 'UFC') {
    if (hasUfc) return 'UFC';
    if (hasDc) return 'DC';
    return 'AC';
  }

  if (req === 'DC') {
    if (hasDc) return 'DC';
    if (hasUfc) return 'UFC';
    return 'AC';
  }

  if (req === 'AC') {
    if (hasAc) return 'AC';
    if (hasDc) return 'DC';
    return 'UFC';
  }

  return hasUfc ? 'UFC' : (hasDc ? 'DC' : 'AC');
}

/**
 * Compares all active cards for a specific charging station.
 * Returns sorted list with savings analysis and best card indicator.
 */
function compareCardsForStation(station, sessionParams = {}) {
  const cards = loadUserCards().filter(c => c.isDefaultActive !== false && c.enabled !== false && c.isActive !== false && c.onlineImplemented !== false && !c.unimplemented);
  if (cards.length === 0) {
    return { ok: false, message: 'Žiadne aktívne karty', comparisons: [], comparison: [] };
  }

  const rawParams = sessionParams.sessionParams ? { ...sessionParams.sessionParams, ...sessionParams } : sessionParams;

  // Determine station tech taking station speed & real hardware ports into account
  const requestedTech = rawParams.technology || rawParams.tech || 'AUTO';
  const tech = resolveEffectiveStationTechnology(station, requestedTech);
  const maxPowerKw = Number(station.maxPowerKw) || (tech === 'UFC' ? 150 : (tech === 'DC' ? 50 : 22));
  const speedTier = tech === 'UFC' ? 'UFC (150+ kW)' : (tech === 'DC' ? 'DC (50-149 kW)' : 'AC (do 22 kW)');

  const targetCurr = rawParams.targetCurrency || rawParams.currency || 'CZK';
  const durationMin = Math.max(
    Number(rawParams.durationMin != null ? rawParams.durationMin : rawParams.minutes) ||
      (tech === 'UFC' ? 25 : (tech === 'DC' ? 45 : 60)),
    1
  );

  const enhancedParams = { ...rawParams, technology: tech, durationMin, targetCurrency: targetCurr, currency: targetCurr };
  const results = cards.map(c => calculateSessionCost(c, station, enhancedParams));

  // Split supported and unsupported cards
  const supportedResults = results.filter(r => r.isSupported !== false && Number.isFinite(r.totalPrice));
  const unsupportedResults = results.filter(r => r.isSupported === false || !Number.isFinite(r.totalPrice));

  // Sort supported ascending by total price
  supportedResults.sort((a, b) => a.totalPrice - b.totalPrice);

  const cheapest = supportedResults[0] || null;
  const mostExpensive = supportedResults[supportedResults.length - 1] || null;

  supportedResults.forEach((r, idx) => {
    r.isCheapest = idx === 0;
    r.isMostExpensive = idx === supportedResults.length - 1 && supportedResults.length > 1;
    r.savingsVsMax = mostExpensive ? Number((mostExpensive.totalPrice - r.totalPrice).toFixed(2)) : 0;
    r.differenceVsCheapest = cheapest ? Number((r.totalPrice - cheapest.totalPrice).toFixed(2)) : 0;
  });

  unsupportedResults.forEach(r => {
    r.isCheapest = false;
    r.isMostExpensive = false;
    r.savingsVsMax = 0;
    r.differenceVsCheapest = 0;
  });

  const finalResults = [...supportedResults, ...unsupportedResults];

  return {
    ok: true,
    stationId: station.id,
    stationName: station.name,
    operator: station.operator || station.network,
    technology: tech,
    requestedTechnology: requestedTech,
    maxPowerKw,
    speedTier,
    kwh: enhancedParams.kwh || 30,
    durationMin,
    currency: targetCurr,
    targetCurrency: targetCurr,
    cheapestCard: cheapest ? cheapest.cardName : 'Žiadna podporovaná karta',
    cheapest,
    mostExpensive,
    maxSavings: cheapest && mostExpensive ? {
      amountConverted: cheapest.savingsVsMax,
      fromCard: mostExpensive.cardName,
      toCard: cheapest.cardName
    } : null,
    comparisons: finalResults,
    comparison: finalResults
  };
}

/**
 * Card Management API helpers
 */
function listCards() {
  return loadUserCards();
}

function updateCardTariff(cardId, newTariffId) {
  const cards = loadUserCards();
  const card = cards.find(c => c.id === cardId);
  if (!card) return { ok: false, error: 'Karta nenájdená' };
  card.selectedTariff = newTariffId;
  card.activeTariffId = newTariffId;
  normalizeCardProperties(card);
  saveUserCards();
  return { ok: true, card };
}

function toggleCardActive(cardId, enabled) {
  const cards = loadUserCards();
  const card = cards.find(c => c.id === cardId);
  if (!card) return { ok: false, error: 'Karta nenájdená' };
  if (enabled && (card.onlineImplemented === false || card.unimplemented === true)) {
    return { ok: false, error: 'Tento poskytovateľ zatiaľ nie je implementovaný online a nie je možné ho aktivovať.' };
  }
  const val = Boolean(enabled);
  card.enabled = val;
  card.isDefaultActive = val;
  card.isActive = val;
  normalizeCardProperties(card);
  saveUserCards();
  return { ok: true, card };
}

function addCustomCard(cardData = {}) {
  const cards = loadUserCards();
  const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const tName = String(cardData.tariffName || 'Vlastný tarif').trim();
  const freeMinGlobal = Number(cardData.freeMinutes != null ? cardData.freeMinutes : 60);
  const overtimeGlobal = Number(cardData.idleFeePerMin != null ? cardData.idleFeePerMin : (cardData.overtimeRateMin != null ? cardData.overtimeRateMin : 1.0));

  const newCard = {
    id,
    name: String(cardData.name || 'Moja nová karta').trim(),
    provider: String(cardData.provider || 'Vlastný poskytovateľ').trim(),
    icon: cardData.icon || '💳',
    color: cardData.color || '#546e7a',
    description: String(cardData.description || 'Vlastná pridaná karta').trim(),
    isCustom: true,
    isDefaultActive: true,
    enabled: true,
    selectedTariff: 'custom',
    availableTariffs: [{ id: 'custom', name: tName, monthlyFeeCzk: Number(cardData.monthlyFeeCzk) || 0 }],
    customRates: {
      AC: {
        priceKwh: Number(cardData.priceAc != null ? cardData.priceAc : 9.50),
        freeMin: Number(cardData.freeMinAc != null ? cardData.freeMinAc : freeMinGlobal),
        overtimeRateMin: Number(cardData.overtimeAc != null ? cardData.overtimeAc : overtimeGlobal)
      },
      DC: {
        priceKwh: Number(cardData.priceDc != null ? cardData.priceDc : 12.50),
        freeMin: Number(cardData.freeMinDc != null ? cardData.freeMinDc : freeMinGlobal),
        overtimeRateMin: Number(cardData.overtimeDc != null ? cardData.overtimeDc : overtimeGlobal)
      },
      UFC: {
        priceKwh: Number(cardData.priceUfc != null ? cardData.priceUfc : 14.50),
        freeMin: Number(cardData.freeMinUfc != null ? cardData.freeMinUfc : freeMinGlobal),
        overtimeRateMin: Number(cardData.overtimeUfc != null ? cardData.overtimeUfc : overtimeGlobal)
      }
    }
  };

  cards.push(newCard);
  saveUserCards();
  return { ok: true, id: newCard.id, isCustom: true, card: newCard, ...newCard };
}

function deleteCustomCard(cardId) {
  const cards = loadUserCards();
  const idx = cards.findIndex(c => c.id === cardId);
  if (idx === -1) return { ok: false, error: 'Karta nenájdená' };
  if (!cardId.startsWith('custom_')) {
    return { ok: false, error: 'Štandardné vstavané karty nie je možné vymazať, iba deaktivovať' };
  }
  cards.splice(idx, 1);
  saveUserCards();
  return { ok: true, deletedId: cardId };
}

/**
 * Resolves distinct charging speed tiers for a station based on its ports, technologies, and maxPowerKw.
 * If all ports have the same speed (e.g. 4x 22 kW AC), returns 1 tier.
 * If ports have different speeds (e.g. 1x 22 kW AC + 1x 50 kW DC), returns distinct tiers.
 */
function getStationDistinctSpeedTiers(station) {
  const ports = Array.isArray(station?.ports) ? station.ports : [];
  const techs = Array.isArray(station?.technologies) ? station.technologies.map(t => String(t).toUpperCase()) : [];
  const maxP = Number(station?.maxPowerKw) || 0;

  if (ports.length > 0) {
    const tierMap = new Map();
    for (const p of ports) {
      const pTech = String(p.technology || '').toUpperCase();
      let pKw = Number(p.powerKw) || 0;
      let tech = 'AC';

      if (pTech === 'UFC' || (pTech === 'DC' && pKw >= 150) || pKw >= 150) {
        tech = 'UFC';
        pKw = pKw || 150;
      } else if (pTech === 'DC' || (pTech !== 'AC' && pKw >= 40)) {
        tech = 'DC';
        pKw = pKw || 50;
      } else {
        tech = 'AC';
        pKw = pKw || 22;
      }

      const key = `${tech}_${pKw}`;
      if (!tierMap.has(key)) {
        tierMap.set(key, {
          technology: tech,
          powerKw: pKw,
          label: `${pKw}kW ${tech}`
        });
      }
    }

    const tiers = Array.from(tierMap.values());
    if (tiers.length > 0) {
      tiers.sort((a, b) => a.powerKw - b.powerKw);
      return tiers;
    }
  }

  // If no ports metadata, inspect technologies array
  if (techs.length > 0) {
    const tiers = [];
    const hasAc = techs.includes('AC');
    const hasDc = techs.includes('DC');
    const hasUfc = techs.includes('UFC') || (hasDc && maxP >= 150);

    if (hasAc && (hasDc || hasUfc)) {
      tiers.push({ technology: 'AC', powerKw: 22, label: '22kW AC' });
      if (hasUfc) {
        tiers.push({ technology: 'UFC', powerKw: Math.max(maxP, 150), label: `${Math.max(maxP, 150)}kW UFC` });
      } else if (hasDc) {
        tiers.push({ technology: 'DC', powerKw: Math.min(Math.max(maxP, 50), 149), label: `${Math.min(Math.max(maxP, 50), 149)}kW DC` });
      }
      return tiers;
    } else if (hasUfc) {
      return [{ technology: 'UFC', powerKw: Math.max(maxP, 150), label: `${Math.max(maxP, 150)}kW UFC` }];
    } else if (hasDc) {
      return [{ technology: 'DC', powerKw: Math.min(Math.max(maxP, 50), 149), label: `${Math.min(Math.max(maxP, 50), 149)}kW DC` }];
    } else {
      return [{ technology: 'AC', powerKw: Math.min(maxP || 22, 22), label: `${Math.min(maxP || 22, 22)}kW AC` }];
    }
  }

  // Fallback purely on maxPowerKw
  if (maxP >= 150) {
    return [{ technology: 'UFC', powerKw: maxP, label: `${maxP}kW UFC` }];
  } else if (maxP >= 50) {
    return [{ technology: 'DC', powerKw: maxP, label: `${maxP}kW DC` }];
  } else {
    return [{ technology: 'AC', powerKw: maxP || 22, label: `${maxP || 22}kW AC` }];
  }
}

module.exports = {
  listCards,
  updateCardTariff,
  toggleCardActive,
  addCustomCard,
  deleteCustomCard,
  resolveStationFamily,
  resolveCardRate,
  calculateSessionCost,
  compareCardsForStation,
  resolveEffectiveStationTechnology,
  getStationDistinctSpeedTiers,
  BUILT_IN_CARDS
};
