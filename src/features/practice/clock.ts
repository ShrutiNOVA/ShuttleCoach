import type { DrillCue, PracticePlan, SessionRecord } from './model';

type Phase = 'ready' | 'active' | 'recovery' | 'complete';
export type LiveSession = {
  plan: PracticePlan;
  cues: DrillCue[];
  id: string;
  date: string;
  phase: Phase;
  rep: number;
  deadline: number;
  remainingMs: number;
  paused: boolean;
};

export type ClockAction =
  | { type: 'start'; plan: PracticePlan; cues: DrillCue[]; now: number; date: string; id: string }
  | { type: 'tick' | 'pause' | 'resume'; now: number }
  | { type: 'reset' };

export function phaseSeconds(session: LiveSession) {
  switch (session.phase) {
    case 'ready': return session.plan.ready;
    case 'active': return session.plan.active;
    case 'recovery': return session.plan.rest;
    case 'complete': return 0;
  }
}

export function advance(session: LiveSession, now: number): LiveSession {
  let next = session;
  while (next.phase !== 'complete' && now >= next.deadline) {
    if (next.phase === 'ready') {
      next = { ...next, phase: 'active', deadline: next.deadline + next.plan.active * 1000 };
    } else if (next.phase === 'active') {
      next = next.rep === next.plan.reps
        ? { ...next, phase: 'complete', remainingMs: 0 }
        : { ...next, phase: 'recovery', deadline: next.deadline + next.plan.rest * 1000 };
    } else {
      next = { ...next, phase: 'active', rep: next.rep + 1, deadline: next.deadline + next.plan.active * 1000 };
    }
  }
  if (next.phase === 'complete') return next;

  const remainingMs = next.deadline - now;
  if (session === next && Math.ceil(remainingMs / 1000) === Math.ceil(next.remainingMs / 1000)) return next;
  return { ...next, remainingMs };
}

export function clockReducer(session: LiveSession | null, action: ClockAction): LiveSession | null {
  if (action.type === 'reset') return null;
  if (action.type === 'start') {
    const remainingMs = action.plan.ready * 1000;
    return {
      plan: action.plan, cues: action.cues, date: action.date, id: action.id,
      phase: 'ready', rep: 1, remainingMs, deadline: action.now + remainingMs, paused: false,
    };
  }
  if (!session || session.phase === 'complete') return session;
  if (action.type === 'resume') {
    return session.paused ? { ...session, paused: false, deadline: action.now + session.remainingMs } : session;
  }
  if (session.paused) return session;
  const next = advance(session, action.now);
  if (action.type === 'tick' || next.phase === 'complete') return next;
  return { ...next, paused: true, remainingMs: next.deadline - action.now };
}

export function toRecord(session: LiveSession): SessionRecord {
  const { plan, phase, rep, id, date, remainingMs } = session;
  const complete = phase === 'complete';
  const timedReps = complete || phase === 'recovery' ? rep : phase === 'active' ? rep - 1 : 0;
  const fullPriorReps = rep - 1;
  const priorTime = phase === 'ready' ? 0 : plan.ready + fullPriorReps * (plan.active + plan.rest);
  const phaseTime = phaseSeconds(session) - remainingMs / 1000;
  const seconds = Math.floor(priorTime + phaseTime + (phase === 'recovery' || complete ? plan.active : 0));
  return { id, date, plan, timedReps, seconds, status: complete ? 'complete' : 'stopped' };
}
