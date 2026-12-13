export type Role = 'USER' | 'ADMIN';
export type Category = 'concert' | 'conference' | 'sports' | 'theatre';
export const CATEGORIES: Category[] = ['concert', 'conference', 'sports', 'theatre'];

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

export type EventInput = Omit<EventItem, 'id'>;

export interface Booking {
  id: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string;
  event: EventItem;
}

export interface SearchFilters {
  name?: string;
  venue?: string;
  category?: Category | '';
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}
