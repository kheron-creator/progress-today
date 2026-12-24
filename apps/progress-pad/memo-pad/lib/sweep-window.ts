// The Mind Sweep pop-out when it opens as its own window (browsers without Picture-in-Picture for pages).
import { startAnalytics } from './analytics';
import { mountSweep } from './sweep';

startAnalytics('sweep');
mountSweep(document, window);
