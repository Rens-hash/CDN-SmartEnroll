-- SMART ENROLL Database Seed Data
-- Seed 001: Base Data
-- Description: Initial data for semesters, year levels, and sample academic year

-- ============================================================================
-- SEMESTERS
-- ============================================================================

INSERT INTO public.semesters (name, code) VALUES
    ('First Semester', '1ST'),
    ('Second Semester', '2ND'),
    ('Summer Term', 'SUM')
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- YEAR LEVELS
-- ============================================================================

INSERT INTO public.year_levels (level, name) VALUES
    (1, 'First Year'),
    (2, 'Second Year'),
    (3, 'Third Year'),
    (4, 'Fourth Year')
ON CONFLICT (level) DO NOTHING;

-- ============================================================================
-- ACADEMIC YEAR
-- ============================================================================

INSERT INTO public.academic_years (year_start, year_end, is_active) VALUES
    (2024, 2025, true)
ON CONFLICT (year_start, year_end) DO NOTHING;

-- ============================================================================
-- DEPARTMENTS
-- ============================================================================

INSERT INTO public.departments (name, code, description, is_active) VALUES
    ('College of Arts and Sciences', 'CAS', 'Offers programs in liberal arts, sciences, and education', true),
    ('College of Business and Accountancy', 'CBA', 'Offers programs in business administration and accountancy', true),
    ('College of Engineering and Technology', 'CET', 'Offers programs in engineering and information technology', true),
    ('College of Teacher Education', 'CTE', 'Offers programs in education and teaching', true)
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- PROGRAMS
-- ============================================================================

-- Get department IDs (we'll use them in the INSERT)
DO $$
DECLARE
    cas_id UUID;
    cba_id UUID;
    cet_id UUID;
    cte_id UUID;
BEGIN
    SELECT id INTO cas_id FROM public.departments WHERE code = 'CAS';
    SELECT id INTO cba_id FROM public.departments WHERE code = 'CBA';
    SELECT id INTO cet_id FROM public.departments WHERE code = 'CET';
    SELECT id INTO cte_id FROM public.departments WHERE code = 'CTE';

    INSERT INTO public.programs (department_id, name, code, description, duration_years, is_active) VALUES
        -- CAS Programs
        (cas_id, 'Bachelor of Science in Psychology', 'BSPSY', 'Four-year program in psychology', 4, true),
        (cas_id, 'Bachelor of Science in Biology', 'BSBIO', 'Four-year program in biological sciences', 4, true),
        
        -- CBA Programs
        (cba_id, 'Bachelor of Science in Business Administration', 'BSBA', 'Four-year program in business administration', 4, true),
        (cba_id, 'Bachelor of Science in Accountancy', 'BSA', 'Four-year program in accountancy', 4, true),
        
        -- CET Programs
        (cet_id, 'Bachelor of Science in Computer Science', 'BSCS', 'Four-year program in computer science', 4, true),
        (cet_id, 'Bachelor of Science in Information Technology', 'BSIT', 'Four-year program in information technology', 4, true),
        
        -- CTE Programs
        (cte_id, 'Bachelor of Elementary Education', 'BEED', 'Four-year program in elementary education', 4, true),
        (cte_id, 'Bachelor of Secondary Education', 'BSED', 'Four-year program in secondary education', 4, true)
    ON CONFLICT (code) DO NOTHING;
END $$;

-- ============================================================================
-- SAMPLE SUBJECTS (Computer Science Program)
-- ============================================================================

INSERT INTO public.subjects (code, description, lecture_units, lab_units, is_active) VALUES
    -- First Year, First Semester
    ('GE 101', 'Purposive Communication', 3.0, 0.0, true),
    ('GE 102', 'Mathematics in the Modern World', 3.0, 0.0, true),
    ('GE 103', 'Understanding the Self', 3.0, 0.0, true),
    ('CS 101', 'Introduction to Computing', 2.0, 1.0, true),
    ('CS 102', 'Computer Programming 1', 2.0, 1.0, true),
    ('PE 101', 'Physical Education 1', 2.0, 0.0, true),
    ('NSTP 101', 'National Service Training Program 1', 3.0, 0.0, true),
    
    -- First Year, Second Semester
    ('GE 104', 'Readings in Philippine History', 3.0, 0.0, true),
    ('GE 105', 'The Contemporary World', 3.0, 0.0, true),
    ('GE 106', 'Art Appreciation', 3.0, 0.0, true),
    ('CS 103', 'Computer Programming 2', 2.0, 1.0, true),
    ('CS 104', 'Discrete Mathematics', 3.0, 0.0, true),
    ('PE 102', 'Physical Education 2', 2.0, 0.0, true),
    ('NSTP 102', 'National Service Training Program 2', 3.0, 0.0, true),
    
    -- Second Year, First Semester
    ('GE 107', 'Ethics', 3.0, 0.0, true),
    ('GE 108', 'Science, Technology and Society', 3.0, 0.0, true),
    ('CS 201', 'Data Structures and Algorithms', 2.0, 1.0, true),
    ('CS 202', 'Object-Oriented Programming', 2.0, 1.0, true),
    ('CS 203', 'Database Management Systems', 2.0, 1.0, true),
    ('PE 103', 'Physical Education 3', 2.0, 0.0, true),
    
    -- Second Year, Second Semester
    ('GE 109', 'Rizal Course', 3.0, 0.0, true),
    ('CS 204', 'Web Development', 2.0, 1.0, true),
    ('CS 205', 'Information Management', 3.0, 0.0, true),
    ('CS 206', 'Operating Systems', 2.0, 1.0, true),
    ('CS 207', 'Human Computer Interaction', 3.0, 0.0, true),
    ('PE 104', 'Physical Education 4', 2.0, 0.0, true)
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- SAMPLE INSTRUCTORS
-- ============================================================================

DO $$
DECLARE
    cet_id UUID;
BEGIN
    SELECT id INTO cet_id FROM public.departments WHERE code = 'CET';

    INSERT INTO public.instructors (first_name, last_name, email, department_id, is_active) VALUES
        ('Maria', 'Santos', 'maria.santos@cdn.edu.ph', cet_id, true),
        ('Juan', 'Dela Cruz', 'juan.delacruz@cdn.edu.ph', cet_id, true),
        ('Ana', 'Reyes', 'ana.reyes@cdn.edu.ph', cet_id, true),
        ('Pedro', 'Garcia', 'pedro.garcia@cdn.edu.ph', cet_id, true),
        ('Elena', 'Mendoza', 'elena.mendoza@cdn.edu.ph', cet_id, true)
    ON CONFLICT (email) DO NOTHING;
END $$;

-- ============================================================================
-- SAMPLE CLASSROOMS
-- ============================================================================

INSERT INTO public.classrooms (room_code, building, capacity, is_active) VALUES
    ('RM-101', 'Main Building', 40, true),
    ('RM-102', 'Main Building', 40, true),
    ('RM-103', 'Main Building', 35, true),
    ('RM-201', 'Main Building', 40, true),
    ('RM-202', 'Main Building', 40, true),
    ('LAB-101', 'Computer Laboratory', 35, true),
    ('LAB-102', 'Computer Laboratory', 35, true),
    ('LAB-103', 'Computer Laboratory', 30, true)
ON CONFLICT (room_code) DO NOTHING;

-- ============================================================================
-- SAMPLE REQUIREMENT DEFINITIONS
-- ============================================================================

INSERT INTO public.requirement_definitions (
    name, 
    description, 
    required_for_new, 
    required_for_old, 
    required_for_transferee, 
    required_for_returning,
    accepted_formats,
    max_file_size_mb,
    is_active
) VALUES
    (
        'PSA Birth Certificate',
        'Original PSA-issued birth certificate',
        true,
        false,
        true,
        false,
        ARRAY['jpg', 'jpeg', 'png', 'pdf'],
        5,
        true
    ),
    (
        'Form 138 (Report Card)',
        'Report card from previous school',
        true,
        false,
        true,
        false,
        ARRAY['jpg', 'jpeg', 'png', 'pdf'],
        5,
        true
    ),
    (
        'Form 137 (Permanent Record)',
        'Permanent record from previous school',
        true,
        false,
        true,
        false,
        ARRAY['jpg', 'jpeg', 'png', 'pdf'],
        5,
        true
    ),
    (
        'Certificate of Good Moral Character',
        'Good moral certificate from previous school',
        true,
        false,
        true,
        true,
        ARRAY['jpg', 'jpeg', 'png', 'pdf'],
        5,
        true
    ),
    (
        '2x2 ID Picture',
        'Recent 2x2 ID picture with white background',
        true,
        true,
        true,
        true,
        ARRAY['jpg', 'jpeg', 'png'],
        2,
        true
    ),
    (
        'Transcript of Records',
        'Official transcript of records from previous institution',
        false,
        false,
        true,
        false,
        ARRAY['pdf'],
        10,
        true
    ),
    (
        'Certificate of Transfer Credentials',
        'Transfer credentials from previous school',
        false,
        false,
        true,
        false,
        ARRAY['jpg', 'jpeg', 'png', 'pdf'],
        5,
        true
    ),
    (
        'Previous Semester Clearance',
        'Clearance from previous semester',
        false,
        true,
        false,
        true,
        ARRAY['jpg', 'jpeg', 'png', 'pdf'],
        5,
        true
    ),
    (
        'Previous Semester Grades',
        'Copy of grades from previous semester',
        false,
        true,
        false,
        true,
        ARRAY['jpg', 'jpeg', 'png', 'pdf'],
        5,
        true
    ),
    (
        'Class Card',
        'Class card or screenshot of class card from previous semester',
        false,
        true,
        false,
        true,
        ARRAY['jpg', 'jpeg', 'png', 'pdf'],
        5,
        true
    )
ON CONFLICT DO NOTHING;

-- ============================================================================
-- SAMPLE ENROLLMENT PERIOD
-- ============================================================================

DO $$
DECLARE
    ay_id UUID;
    sem_id UUID;
BEGIN
    SELECT id INTO ay_id FROM public.academic_years WHERE year_start = 2024 AND year_end = 2025;
    SELECT id INTO sem_id FROM public.semesters WHERE code = '1ST';

    INSERT INTO public.enrollment_periods (
        academic_year_id,
        semester_id,
        opening_date,
        closing_date,
        allowed_classifications,
        is_open,
        announcement
    ) VALUES (
        ay_id,
        sem_id,
        '2024-06-01 00:00:00+08'::timestamptz,
        '2024-08-31 23:59:59+08'::timestamptz,
        ARRAY['new', 'old', 'transferee', 'returning'],
        true,
        'Enrollment for Academic Year 2024-2025 First Semester is now open! Please complete your enrollment application before the deadline.'
    )
    ON CONFLICT DO NOTHING;
END $$;

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================

DO $$
BEGIN
    RAISE NOTICE 'Base data seeded successfully!';
    RAISE NOTICE 'Created: Semesters, Year Levels, Departments, Programs, Sample Subjects, Instructors, Classrooms, Requirements, and Enrollment Period';
END $$;
