-- Review-only additive proposal. Never run without confirming the development schema.
-- Keeps profile identity/FKs unchanged and uses one active timer per session.
BEGIN;
DO $$
BEGIN
  IF to_regclass('public.practice_sessions') IS NULL OR to_regclass('public.session_sequence_steps') IS NULL THEN
    RAISE EXCEPTION 'Required base tables are missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='practice_sessions' AND column_name='status') THEN
    RAISE EXCEPTION 'practice_sessions.status precondition failed';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='practice_sessions' AND column_name IN ('repetition_remaining_ms','recovery_remaining_ms')) THEN
    RAISE EXCEPTION 'Conflicting separate-timer proposal columns exist; reconcile manually';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.practice_sessions'::regclass AND conname='practice_sessions_status_check') THEN
    RAISE EXCEPTION 'Existing status constraint must be reviewed and reconciled before this proposal';
  END IF;
END $$;

ALTER TABLE public.practice_sessions
  ADD COLUMN current_phase VARCHAR(20),
  ADD COLUMN active_timer_type VARCHAR(20),
  ADD COLUMN active_timer_started_at TIMESTAMPTZ,
  ADD COLUMN active_timer_remaining_ms BIGINT,
  ADD COLUMN active_sequence_step_id UUID,
  ADD COLUMN termination_reason VARCHAR(100);
ALTER TABLE public.session_sequence_steps
  ADD COLUMN shot_completed_at TIMESTAMPTZ,
  ADD COLUMN returned_to_centre_at TIMESTAMPTZ;

ALTER TABLE public.practice_sessions
  ADD CONSTRAINT practice_sessions_status_lifecycle_check CHECK (status IN ('CREATED','IN_PROGRESS','PAUSED','COMPLETED','ABANDONED')) NOT VALID,
  ADD CONSTRAINT practice_sessions_current_phase_check CHECK (current_phase IS NULL OR current_phase IN ('PREPARATION','MOVE','SHOT','RETURN_CENTRE','RECOVERY')) NOT VALID,
  ADD CONSTRAINT practice_sessions_active_timer_type_check CHECK (active_timer_type IS NULL OR active_timer_type IN ('PREPARATION','REPETITION','RECOVERY')) NOT VALID,
  ADD CONSTRAINT practice_sessions_timer_remaining_check CHECK (active_timer_remaining_ms IS NULL OR active_timer_remaining_ms >= 0) NOT VALID,
  ADD CONSTRAINT practice_sessions_termination_reason_check CHECK (termination_reason IS NULL OR length(trim(termination_reason)) > 0) NOT VALID,
  ADD CONSTRAINT practice_sessions_timer_consistency_check CHECK (
    (active_timer_type IS NULL AND active_timer_started_at IS NULL AND active_timer_remaining_ms IS NULL)
    OR (active_timer_type IS NOT NULL AND active_timer_remaining_ms IS NOT NULL
      AND ((status = 'PAUSED' AND active_timer_started_at IS NULL)
        OR (status = 'IN_PROGRESS' AND active_timer_started_at IS NOT NULL)))
  ) NOT VALID;
CREATE UNIQUE INDEX session_sequence_steps_session_id_id_uq ON public.session_sequence_steps(session_id,id);
ALTER TABLE public.practice_sessions
  ADD CONSTRAINT practice_sessions_active_step_fk FOREIGN KEY (id, active_sequence_step_id)
  REFERENCES public.session_sequence_steps(session_id, id)
  ON DELETE SET NULL (active_sequence_step_id) NOT VALID;
CREATE INDEX IF NOT EXISTS practice_sessions_user_status_created_idx ON public.practice_sessions(user_id,status,created_at DESC);
-- Legacy rows remain NULL in new fields and are treated as pre-lifecycle records; service
-- operations must reject resuming a legacy row until it is explicitly migrated/backfilled.
COMMIT;

-- Rollback consideration: a rollback would discard active timer, phase, termination,
-- and phase timestamp data. Do not roll back while in-flight sessions depend on it.
