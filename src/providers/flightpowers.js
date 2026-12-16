// FlightPowers (Google Flights) via RapidAPI. Offre BASIC gratuite : plafond dur, pas de facturation au-delà.
// Pas de choix du pays : interrogé une seule fois. 1 requête par couple d'aéroports (CDG/ORY × HND/NRT…).
import { reserve } from '../budget.js';
import { postJSON } from '../http.js';
import { airportPairs } from '../places.js';
import { ROUTE_LIMITS } from '../config.js';
import { pool } from '../util.js';

export const FP_HOST = 'google-flights-live-api.p.rapidapi.com';
export const fpHeaders = () => ({ 'x-rapidapi-key': process.env.RAPIDAPI_KEY, 'x-rapidapi-host': FP_HOST });
const pairs = (q) => airportPairs(q.from, q.to, ROUTE_LIMITS.flightpowers);

export default {
  id: 'flightpowers', label: 'Google Flights (FlightPowers)', budgetKey: 'flightpowers', markets: 'single',
  enabled: () => !!process.env.RAPIDAPI_KEY && process.env.FLIGHTPOWERS_ENABLED !== 'false',
  routes: (q) => {
    const n = airportPairs(q.from, q.to).length - ROUTE_LIMITS.flightpowers;
    return { searched: pairs(q).map((p) => p.label), omitted: n > 0 ? [`${n} couple(s) d'aéroports non cherché(s) (limite ${ROUTE_LIMITS.flightpowers})`] : [] };
  },
  async search({ from, to, date, returnDate }) {
    const res = await pool(pairs({ from, to }), 2, async ({ a, b, label }) => {
      reserve('flightpowers');
      const base = { from_airport: a, to_airport: b, departure_date: date, currency: 'EUR', sort_type: 'Price', limit: 15 };
      const path = returnDate ? 'roundtrip' : 'oneway';
      const j = await postJSON(`https://${FP_HOST}/api/google_flights/${path}/v1`, returnDate ? { ...base, return_date: returnDate } : base, { headers: fpHeaders() });
      const rows = Array.isArray(j) ? j : j.data || j.results || [];
      return rows.map((x) => ({
        site: 'Google Flights', route: label, carrier: x.departure_flight_airline || x.airline || '?',
        stops: x.total_stops ?? x.stops ?? 0,
        durationMin: Math.round((x.total_duration_seconds ?? x.duration_seconds ?? 0) / 60) || null,
        price: x.total_price_as_number ?? x.price_as_number, currency: 'EUR', url: x.buy_link || null,
      })).filter((x) => x.price);
    });
    return res.flat();
  },
};
