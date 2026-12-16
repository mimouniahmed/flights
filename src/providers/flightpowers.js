// FlightPowers (Google Flights) via RapidAPI. Offre BASIC gratuite : plafond dur, pas de facturation au-delà.
// Pas de choix du pays : interrogé une seule fois.
import { reserve } from '../budget.js';
import { postJSON } from '../http.js';
import { place } from '../places.js';

export const FP_HOST = 'google-flights-live-api.p.rapidapi.com';
export const fpHeaders = () => ({ 'x-rapidapi-key': process.env.RAPIDAPI_KEY, 'x-rapidapi-host': FP_HOST });

export default {
  id: 'flightpowers', label: 'Google Flights (FlightPowers)', budgetKey: 'flightpowers', markets: 'single',
  enabled: () => !!process.env.RAPIDAPI_KEY && process.env.FLIGHTPOWERS_ENABLED !== 'false',
  async search({ from, to, date, returnDate }) {
    reserve('flightpowers');
    const base = { from_airport: place(from).main, to_airport: place(to).main, departure_date: date, currency: 'EUR', sort_type: 'Price', limit: 15 };
    const path = returnDate ? 'roundtrip' : 'oneway';
    const j = await postJSON(`https://${FP_HOST}/api/google_flights/${path}/v1`, returnDate ? { ...base, return_date: returnDate } : base, { headers: fpHeaders() });
    const rows = Array.isArray(j) ? j : j.data || j.results || [];
    return rows.map((o) => ({
      site: 'Google Flights', carrier: o.departure_flight_airline || o.airline || '?',
      stops: o.total_stops ?? o.stops ?? 0,
      durationMin: Math.round((o.total_duration_seconds ?? o.duration_seconds ?? 0) / 60) || null,
      price: o.total_price_as_number ?? o.price_as_number, currency: 'EUR', url: o.buy_link || null,
    })).filter((o) => o.price);
  },
};
