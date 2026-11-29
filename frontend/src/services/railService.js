import api from './api';
import { TRAINS_MOCK } from '../data/trainsMock';
import { STATIONS_MOCK } from '../data/stationsMock';
import { NOTIFICATIONS_MOCK } from '../data/notificationsMock';
import {
  ADMIN_STATS_MOCK,
  ETA_ACCURACY_TREND_MOCK,
  DELAY_CAUSE_BREAKDOWN_MOCK,
  MODEL_COMPARISON_MOCK,
  FEATURE_IMPORTANCE_MOCK,
  SEASON_ERROR_BREAKDOWN_MOCK,
  TRAIN_TYPE_ERROR_BREAKDOWN_MOCK,
  DELAY_PROPAGATION_MOCK,
  SYSTEM_LOGS_MOCK,
} from '../data/adminMock';

const USE_MOCK = import.meta.env.VITE_USE_MOCK_DATA !== 'false';
const CACHE_KEY = 'railpulse_offline_cache';

const PNR_MOCK = {
  '2849103841': {
    pnr: '284-9103841',
    trainNumber: '12952',
    passengerName: 'Rajesh Varma',
    coach: 'B4',
    seat: '24 (Side Lower)',
    boarding: 'New Delhi (NDLS)',
    destination: 'Mumbai Central (MMCT)',
    status: 'CNF',
  },
  '4518291044': {
    pnr: '451-8291044',
    trainNumber: '12954',
    passengerName: 'Anita Sharma',
    coach: 'A1',
    seat: '12 (Upper)',
    boarding: 'H. Nizamuddin (NZM)',
    destination: 'Mumbai Central (MMCT)',
    status: 'CNF',
  },
  '7392014588': {
    pnr: '739-2014588',
    trainNumber: '20902',
    passengerName: 'Vikram Patel',
    coach: 'EC1',
    seat: '18 (Window)',
    boarding: 'Gandhinagar (GNC)',
    destination: 'Mumbai Central (MMCT)',
    status: 'CNF',
  },
};

function saveCache(key, value) {
  try {
    const existing = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    existing[key] = { data: value, cachedAt: new Date().toISOString() };
    localStorage.setItem(CACHE_KEY, JSON.stringify(existing));
  } catch {
    // Ignore storage quota errors
  }
}

function readCache(key) {
  try {
    const existing = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    return existing[key]?.data || null;
  } catch {
    return null;
  }
}

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

export const railService = {
  async getTrains(query = '') {
    if (USE_MOCK) {
      await delay();
      if (!query.trim()) saveCache('trains', TRAINS_MOCK);
      const q = query.trim().toLowerCase();
      if (!q) return TRAINS_MOCK;
      return TRAINS_MOCK.filter(
        (t) =>
          t.trainNumber.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.origin.name.toLowerCase().includes(q) ||
          t.destination.name.toLowerCase().includes(q) ||
          t.origin.code.toLowerCase().includes(q) ||
          t.destination.code.toLowerCase().includes(q)
      );
    }
    try {
      const { data } = await api.get('/trains', { params: { q: query } });
      if (!query.trim()) saveCache('trains', data);
      return data;
    } catch (err) {
      const cached = readCache('trains');
      if (cached) return cached;
      throw err;
    }
  },

  async lookupPnr(pnrInput) {
    await delay(150);
    const digits = pnrInput.replace(/\D/g, '');
    if (digits.length !== 10) {
      throw new Error('Please enter a valid 10-digit PNR number.');
    }
    return (
      PNR_MOCK[digits] || {
        pnr: `${digits.slice(0, 3)}-${digits.slice(3)}`,
        trainNumber: '12952',
        passengerName: 'Passenger',
        coach: 'B2',
        seat: '31 (Lower)',
        boarding: 'New Delhi (NDLS)',
        destination: 'Mumbai Central (MMCT)',
        status: 'CNF',
      }
    );
  },

  getOfflineCacheTimestamp() {
    try {
      const existing = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
      return existing.trains?.cachedAt || null;
    } catch {
      return null;
    }
  },

  async getTrainByNumber(trainNumber) {
    if (USE_MOCK) {
      await delay(150);
      return (
        TRAINS_MOCK.find((t) => t.trainNumber === trainNumber) || TRAINS_MOCK[0]
      );
    }
    const { data } = await api.get(`/trains/${trainNumber}`);
    return data;
  },

  async getStations(query = '') {
    if (USE_MOCK) {
      await delay();
      const q = query.trim().toLowerCase();
      if (!q) return STATIONS_MOCK;
      return STATIONS_MOCK.filter(
        (s) =>
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.zone.toLowerCase().includes(q)
      );
    }
    const { data } = await api.get('/stations', { params: { q: query } });
    return data;
  },

  async getNotifications(portal = 'passenger') {
    if (USE_MOCK) {
      await delay(120);
      let custom = [];
      try {
        custom = JSON.parse(localStorage.getItem('railpulse_custom_alerts') || '[]');
      } catch {
        custom = [];
      }
      return [...custom, ...NOTIFICATIONS_MOCK].filter(
        (n) => n.portal === portal
      );
    }
    const { data } = await api.get('/notifications', { params: { portal } });
    return data;
  },

  publishAlert({ title, message, severity = 'warning', portal = 'passenger' }) {
    const newAlert = {
      id: `NTF-${Date.now()}`,
      portal,
      title,
      message,
      severity,
      timestamp: 'Just now',
      read: false,
    };
    try {
      const existing = JSON.parse(
        localStorage.getItem('railpulse_custom_alerts') || '[]'
      );
      localStorage.setItem(
        'railpulse_custom_alerts',
        JSON.stringify([newAlert, ...existing])
      );
    } catch {
      // Ignore storage errors
    }
    return newAlert;
  },

  async getAdminOverview() {
    if (USE_MOCK) {
      await delay();
      return {
        stats: ADMIN_STATS_MOCK,
        accuracyTrend: ETA_ACCURACY_TREND_MOCK,
        delayCauses: DELAY_CAUSE_BREAKDOWN_MOCK,
        modelComparison: MODEL_COMPARISON_MOCK,
        featureImportance: FEATURE_IMPORTANCE_MOCK,
        seasonBreakdown: SEASON_ERROR_BREAKDOWN_MOCK,
        trainTypeBreakdown: TRAIN_TYPE_ERROR_BREAKDOWN_MOCK,
        delayPropagation: DELAY_PROPAGATION_MOCK,
        logs: SYSTEM_LOGS_MOCK,
      };
    }
    const { data } = await api.get('/admin/overview');
    return data;
  },
};
