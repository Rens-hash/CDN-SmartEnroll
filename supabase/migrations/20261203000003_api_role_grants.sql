-- Table grants are required for PostgREST to evaluate the row-level security
-- policies defined in the previous migration.
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

-- Anonymous users may read public academic and enrollment reference data.
-- Row-level security continues to restrict these reads to each table's policy.
GRANT SELECT ON TABLE
    public.academic_years,
    public.semesters,
    public.departments,
    public.programs,
    public.year_levels,
    public.subjects,
    public.subject_prerequisites,
    public.curricula,
    public.curriculum_subjects,
    public.instructors,
    public.classrooms,
    public.sections,
    public.class_schedules,
    public.enrollment_periods,
    public.requirement_definitions,
    public.requirement_assignments
TO anon;

GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated, anon;
