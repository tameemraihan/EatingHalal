ALTER TABLE halal_assessment
    ADD COLUMN model_output TEXT NOT NULL DEFAULT '';

ALTER TABLE halal_assessment
    DROP CONSTRAINT halal_assessment_verdict_check;

ALTER TABLE halal_assessment
    ADD CONSTRAINT halal_assessment_verdict_check
    CHECK (verdict IN ('Halal', 'Haram', 'Mashbooh', 'Unknown'));
