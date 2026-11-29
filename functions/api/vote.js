// POST /api/vote : one vote in "Which model sounds most like GPT-4o?" (lib/vote.js).
// Body: { set, sitting, round, experience, question, model, vote, seconds, opened_before, website }.
// Answers 501 and keeps nothing when the database is missing or VOTE_OPEN is not "yes".
import { storeVote } from '../../lib/vote.js';
export const onRequestPost = (context) => storeVote(context);
