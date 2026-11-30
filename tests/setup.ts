import { BALANCE } from '../src/content/balance';
import { COLLECTION_STEPS } from '../src/content/collections';

// Most tests check exact production numbers with every employee CV handed out;
// the CV collection bonus is switched off here and tested on its own.
COLLECTION_STEPS.splice(0, COLLECTION_STEPS.length);

// Same for the work-stock part of hiring prices (tested on its own).
(BALANCE as { hireResBase: number }).hireResBase = 0;
