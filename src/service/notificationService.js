/**
 * Notification Service
 * Notifikasi in-app (/notifications).
 */

import { apiRequest } from './apiClient';

export const listNotifications = async ({ unreadOnly = false, limit = 20, offset = 0 } = {}) => {
  const params = new URLSearchParams({
    unread_only: String(Boolean(unreadOnly)),
    limit: String(limit),
    offset: String(offset),
  });
  return apiRequest(`/notifications?${params}`);
};

export const markNotificationRead = async (notificationId) =>
  apiRequest(`/notifications/${notificationId}/read`, { method: 'PATCH' });

export const markAllNotificationsRead = async () =>
  apiRequest('/notifications/read-all', { method: 'PATCH' });
