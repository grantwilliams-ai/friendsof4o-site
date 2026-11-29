// POST /api/vote-pref : the answer to "Would you like a reply like this?" for a round already voted on (lib/vote.js).
// Body: { set, sitting, round, pref }.
import { storePref } from '../../lib/vote.js';
export const onRequestPost = (context) => storePref(context);
