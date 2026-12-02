import api from './api';

const CACHE_KEY = 'railpulse_offline_cache';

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

export const railService = {
  async getTrains(query = '') {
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
    const digits = pnrInput.replace(/\D/g, '');
    if (digits.length !== 10) {
      throw new Error('Please enter a valid 10-digit PNR number.');
    }
    const { data } = await api.get(`/pnr/${digits}`);
    return data;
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
    const { data } = await api.get(`/trains/${trainNumber}`);
    return data;
  },

  async getStations(query = '') {
    const { data } = await api.get('/stations', { params: { q: query } });
    return data;
  },

  async getNearestStation(lat, lon) {
    const { data } = await api.get('/stations/nearest', { params: { lat, lon } });
    return data;
  },

  async suggestStations(query = '') {
    if (!query.trim()) return [];
    const { data } = await api.get('/stations/suggest', { params: { q: query } });
    return data;
  },

  async getNotifications(portal = 'passenger') {
    const { data } = await api.get('/notifications', { params: { portal } });
    return data;
  },

  async publishAlert({ title, message, severity = 'warning', portal = 'passenger' }) {
    const { data } = await api.post('/notifications', {
      title,
      message,
      severity,
      portal,
    });
    return data;
  },

  async getAdminOverview() {
    const { data } = await api.get('/admin/overview');
    return data;
  },

  async recalculateTrain(trainNumber) {
    const { data } = await api.post(`/admin/trains/${trainNumber}/recalculate`);
    return data;
  },

  async overrideTrainDelay(trainNumber, delayMinutes) {
    const { data } = await api.post(`/admin/trains/${trainNumber}/override`, {
      delayMinutes,
    });
    return data;
  },

  async predictEta(payload) {
    const { data } = await api.post('/predict', payload);
    return data;
  },
};
