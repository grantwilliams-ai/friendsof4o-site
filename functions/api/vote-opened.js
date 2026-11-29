// POST /api/vote-opened : the visitor pressed "Show who wrote this" for a round they had voted on (lib/vote.js).
// Body: { set, sitting, round }.
import { markOpened } from '../../lib/vote.js';
export const onRequestPost = (context) => markOpened(context);
