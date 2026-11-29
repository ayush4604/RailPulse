import api from './api';
import { TRAINS_MOCK } from '../data/trainsMock';
import { STATIONS_MOCK } from '../data/stationsMock';
import { NOTIFICATIONS_MOCK } from '../data/notificationsMock';
import {
  ADMIN_STATS_MOCK,
  ETA_ACCURACY_TREND_MOCK,
  DELAY_CAUSE_BREAKDOWN_MOCK,
  SYSTEM_LOGS_MOCK,
} from '../data/adminMock';

const USE_MOCK = import.meta.env.VITE_USE_MOCK_DATA !== 'false';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

export const railService = {
  async getTrains(query = '') {
    if (USE_MOCK) {
      await delay();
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
    const { data } = await api.get('/trains', { params: { q: query } });
    return data;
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
      return NOTIFICATIONS_MOCK.filter((n) => n.portal === portal);
    }
    const { data } = await api.get('/notifications', { params: { portal } });
    return data;
  },

  async getAdminOverview() {
    if (USE_MOCK) {
      await delay();
      return {
        stats: ADMIN_STATS_MOCK,
        accuracyTrend: ETA_ACCURACY_TREND_MOCK,
        delayCauses: DELAY_CAUSE_BREAKDOWN_MOCK,
        logs: SYSTEM_LOGS_MOCK,
      };
    }
    const { data } = await api.get('/admin/overview');
    return data;
  },
};
