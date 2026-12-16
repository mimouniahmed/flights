// Sources de calendrier, dans l'ordre de préférence : gratuites et illimitées d'abord.
import travelpayouts from './travelpayouts.js';
import ignav from './ignav.js';
import searchapi from './searchapi.js';
import flightpowers from './flightpowers.js';
import demo from './demo.js';

export const CALENDAR_SOURCES = [travelpayouts, ignav, searchapi, flightpowers];
export { demo as demoCalendar };
