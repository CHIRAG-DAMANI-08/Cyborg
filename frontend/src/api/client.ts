import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001';

export const api = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

export interface SubscribePayload {
  email: string;
  deliveryHour: number;
  deliveryMinute: number;
  timezone: string;
}

export async function subscribe(payload: SubscribePayload): Promise<void> {
  await api.post('/subscribe', payload);
}

export async function unsubscribe(token: string): Promise<void> {
  await api.post(`/unsubscribe?token=${encodeURIComponent(token)}`);
}
