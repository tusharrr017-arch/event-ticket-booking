import type { Booking, EventInput, EventItem, SearchFilters, User } from './types';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';
export const TOKEN_KEY = 'showtime.token';

/** An API failure carrying the server's message and HTTP status. */
export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError("Can't reach the server. Check that the API is running.", 0);
  }

  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data?.error?.message ?? 'Something went wrong', response.status);
  }
  return data as T;
}

/** Drops empty filter values so the query string only carries what the user set. */
function toQuery(filters: SearchFilters): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === '') return;
    params.set(key, key === 'from' || key === 'to' ? new Date(value).toISOString() : value);
  });
  return params.toString();
}

export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<{ user: User }>('/auth/register', { method: 'POST', body }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', { method: 'POST', body }),

  listEvents: () => request<{ events: EventItem[] }>('/events').then((r) => r.events),
  searchEvents: (filters: SearchFilters) =>
    request<{ events: EventItem[] }>(`/events/search?${toQuery(filters)}`).then((r) => r.events),
  createEvent: (body: EventInput) =>
    request<{ event: EventItem }>('/events', { method: 'POST', body }).then((r) => r.event),
  updateEvent: (id: number, body: Partial<EventInput>) =>
    request<{ event: EventItem }>(`/events/${id}`, { method: 'PUT', body }).then((r) => r.event),
  deleteEvent: (id: number) => request<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) =>
    request<{ event: EventItem }>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }).then((r) => r.event),

  bookEvent: (id: number, tickets: number) =>
    request<{ booking: Booking }>(`/events/${id}/book`, { method: 'POST', body: { tickets } }).then((r) => r.booking),
  myBookings: () => request<{ bookings: Booking[] }>('/bookings/me').then((r) => r.bookings),
  cancelBooking: (id: number) =>
    request<{ booking: Booking }>(`/bookings/${id}/cancel`, { method: 'POST' }).then((r) => r.booking),
};
