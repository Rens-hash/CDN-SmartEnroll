import { useState, useEffect } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { StudentLayout } from '../../components/student/StudentLayout'
import { Card } from '../../components/common/Card'
import { Button } from '../../components/common/Button'
import { Loading } from '../../components/common/Loading'
import { Alert } from '../../components/common/Alert'
import { useProfile } from '../../hooks/useProfile'
import { useEnrollment } from '../../hooks/useEnrollment'
import { 
  createEnrollmentApplication, 
  updateEnrollmentApplication,
  isEnrollmentFormComplete,
} from '../../services/enrollmentService'
import {
  assignStudentNumberForEnrollment,
  saveOwnStudentNumberForEnrollment,
} from '../../services/userService'
import { AcademicStanding, StudentClassification } from '../../types'
import { isValidStudentNumber } from '../../utils/validation'
import { 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle 
} from 'lucide-react'

// Import step components
import { Step1StudentInfo } from '../../components/student/enrollment/Step1StudentInfo'
import { Step2AcademicInfo } from '../../components/student/enrollment/Step2AcademicInfo'
import { Step3ParentGuardianInfo } from '../../components/student/enrollment/Step3ParentGuardianInfo'
import { Step4EducationalBackground } from '../../components/student/enrollment/Step4EducationalBackground'

export type EnrollmentFormData = {
  // Step 1: Student Information (profile details with student-ID completion if needed)
  studentNumber?: string
  firstName: string
  middleName?: string
  lastName: string
  dateOfBirth: string
  gender: string
  civilStatus: string
  nationality: string
  contactNumber: string
  email: string
  address: string
  city: string
  province: string
  postalCode?: string
  
  // Step 2: Academic Information
  studentClassification: StudentClassification | ''
  academicStanding: AcademicStanding | ''
  academicYearId: string
  semesterId: string
  programId: string
  yearLevelId: string
  major?: string
  previousSchool?: string
  previousCourse?: string
  previousStudentNumber?: string
  
  // Step 3: Parent/Guardian Information
  parentGuardianName: string
  parentGuardianRelationship: string
  parentGuardianContact: string
  parentGuardianAddress: string
  emergencyContactName: string
  emergencyContactNumber: string
  permanentAddress?: string
  religion?: string
  placeOfBirth?: string
  parents?: string
  indigenousMembership: '' | 'yes' | 'no'
  indigenousGroup?: string
  fourPsMembership: '' | 'yes' | 'no'
  fourPsInclusiveYears?: string
  
  // Step 4: Educational Background
  previousSchoolName?: string
  previousSchoolAddress?: string
  lastYearLevel?: string
  previousAcademicYear?: string
  elementaryPrimarySchool?: string
  elementaryPrimaryInclusiveYears?: string
  collegeLastAttended?: string
  remarksHonor?: string
  elementaryIntermediateSchool?: string
  elementaryIntermediateAddress?: string
  elementaryIntermediateInclusiveYears?: string
  juniorHighSchool?: string
  juniorHighAddress?: string
  juniorHighInclusiveYears?: string
  seniorHighSchool?: string
  seniorHighAddress?: string
  seniorHighInclusiveYears?: string
}

const TOTAL_STEPS = 4

export default function EnrollmentForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const editRequested = searchParams.get('edit') === '1'
  const requestedStep = Number(searchParams.get('step'))
  const { profile, loading: profileLoading } = useProfile()
  const {
    currentApplication,
    enrollmentPeriod,
    refetch,
    loading: enrollmentLoading,
  } = useEnrollment()
  const editMode =
    editRequested &&
    (currentApplication?.status === 'in_progress' ||
      currentApplication?.status === 'for_revision')
  
  const [currentStep, setCurrentStep] = useState(
    requestedStep >= 1 && requestedStep <= TOTAL_STEPS ? requestedStep : 1
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [applicationId, setApplicationId] = useState<string | null>(null)
  const [studentIdSaved, setStudentIdSaved] = useState(false)
  
  const [formData, setFormData] = useState<EnrollmentFormData>({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: '',
    civilStatus: '',
    nationality: 'Filipino',
    contactNumber: '',
    email: '',
    address: '',
    city: '',
    province: '',
    studentClassification: '',
    academicStanding: '',
    academicYearId: '',
    semesterId: '',
    programId: '',
    yearLevelId: '',
    indigenousMembership: '',
    fourPsMembership: '',
    parentGuardianName: '',
    parentGuardianRelationship: '',
    parentGuardianContact: '',
    parentGuardianAddress: '',
    emergencyContactName: '',
    emergencyContactNumber: '',
  })

  // Load profile data and existing application
  useEffect(() => {
    const loadData = async () => {
      if (profile && 'student_number' in profile) {
        // Pre-fill with profile data
        setFormData(prev => ({
          ...prev,
          studentNumber: profile.student_number || prev.studentNumber,
          firstName: profile.first_name,
          middleName: profile.middle_name || undefined,
          lastName: profile.last_name,
          dateOfBirth: profile.date_of_birth,
          gender: profile.gender,
          civilStatus: profile.civil_status,
          nationality: profile.nationality,
          contactNumber: profile.contact_number,
          email: profile.email,
          address: profile.address,
          city: profile.city,
          province: profile.province,
          postalCode: profile.postal_code || undefined,
          studentClassification: profile.student_classification || prev.studentClassification,
        }))

        // Load existing application if any
        if (
          currentApplication &&
          ['in_progress', 'for_revision'].includes(currentApplication.status)
        ) {
          setApplicationId(currentApplication.id)
          setFormData(prev => ({
            ...prev,
            studentClassification:
              profile.student_classification || currentApplication.student_classification,
            academicStanding: currentApplication.academic_standing || '',
            academicYearId: currentApplication.academic_year_id,
            semesterId: currentApplication.semester_id,
            programId: currentApplication.program_id,
            yearLevelId: currentApplication.year_level_id,
            major: currentApplication.major || undefined,
            previousSchool: currentApplication.previous_school || undefined,
            previousCourse: currentApplication.previous_course || undefined,
            previousStudentNumber: currentApplication.previous_student_number || undefined,
            parentGuardianName: currentApplication.parent_guardian_name,
            parentGuardianRelationship: currentApplication.parent_guardian_relationship,
            parentGuardianContact: currentApplication.parent_guardian_contact,
            parentGuardianAddress: currentApplication.parent_guardian_address,
            emergencyContactName: currentApplication.emergency_contact_name,
            emergencyContactNumber: currentApplication.emergency_contact_number,
            permanentAddress: currentApplication.permanent_address || undefined,
            religion: currentApplication.religion || undefined,
            placeOfBirth: currentApplication.place_of_birth || undefined,
            parents: currentApplication.parents || undefined,
            indigenousMembership: currentApplication.is_indigenous === null ||
              currentApplication.is_indigenous === undefined
              ? ''
              : currentApplication.is_indigenous ? 'yes' : 'no',
            indigenousGroup: currentApplication.indigenous_group || undefined,
            fourPsMembership: currentApplication.is_4ps_member === null ||
              currentApplication.is_4ps_member === undefined
              ? ''
              : currentApplication.is_4ps_member ? 'yes' : 'no',
            fourPsInclusiveYears: currentApplication.four_ps_inclusive_years || undefined,
            previousSchoolName: currentApplication.previous_school_name || undefined,
            previousSchoolAddress: currentApplication.previous_school_address || undefined,
            lastYearLevel: currentApplication.last_year_level || undefined,
            previousAcademicYear: currentApplication.previous_academic_year || undefined,
            elementaryPrimarySchool: currentApplication.elementary_primary_school || undefined,
            elementaryPrimaryInclusiveYears:
              currentApplication.elementary_primary_inclusive_years || undefined,
            collegeLastAttended: currentApplication.college_last_attended || undefined,
            remarksHonor: currentApplication.remarks_honor || undefined,
            elementaryIntermediateSchool:
              currentApplication.elementary_intermediate_school || undefined,
            elementaryIntermediateAddress:
              currentApplication.elementary_intermediate_address || undefined,
            elementaryIntermediateInclusiveYears:
              currentApplication.elementary_intermediate_inclusive_years || undefined,
            juniorHighSchool: currentApplication.junior_high_school || undefined,
            juniorHighAddress: currentApplication.junior_high_address || undefined,
            juniorHighInclusiveYears:
              currentApplication.junior_high_inclusive_years || undefined,
            seniorHighSchool: currentApplication.senior_high_school || undefined,
            seniorHighAddress: currentApplication.senior_high_address || undefined,
            seniorHighInclusiveYears:
              currentApplication.senior_high_inclusive_years || undefined,
          }))
        }
      }
    }

    loadData()
  }, [profile, currentApplication])

  const completedApplication = isEnrollmentFormComplete(currentApplication)
  const shouldRedirectToRequirements =
    currentApplication &&
    completedApplication &&
    ['in_progress', 'requirements_incomplete'].includes(currentApplication.status)
  const shouldRedirectToDashboard =
    currentApplication &&
    ['submitted', 'under_review', 'approved', 'officially_enrolled', 'rejected'].includes(
      currentApplication.status
    )

  if (profileLoading || enrollmentLoading) {
    return (
      <StudentLayout currentApplication={currentApplication}>
        <Loading fullScreen message="Loading enrollment form..." />
      </StudentLayout>
    )
  }

  if (!editMode && currentApplication?.status !== 'for_revision') {
    if (shouldRedirectToRequirements) {
      return <Navigate to="/student/requirements" replace />
    }

    if (shouldRedirectToDashboard) {
      return <Navigate to="/student/dashboard" replace />
    }
  }

  // Check if enrollment is allowed
  if (!enrollmentPeriod || !enrollmentPeriod.is_open) {
    return (
      <StudentLayout currentApplication={currentApplication}>
        <Alert
          variant="warning"
          title="Enrollment Not Available"
          message="There is no active enrollment period at this time. Please check back later."
        />
        <div className="mt-4">
          <Button variant="secondary" onClick={() => navigate('/student/dashboard')}>
            Back to Dashboard
          </Button>
        </div>
      </StudentLayout>
    )
  }

  const updateFormData = (updates: Partial<EnrollmentFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }))
  }

  const handleNext = async () => {
    setError('')

    if (!validateStep(currentStep)) {
      setError(
        currentStep === 4
          ? 'For each school record you provide, complete all of its fields.'
          : 'Please fill in all required fields correctly.'
      )
      return
    }

    if (
      currentStep === 1 &&
      profile &&
      'student_number' in profile &&
      ['old', 'returning'].includes(formData.studentClassification) &&
      !profile.student_number
    ) {
      if (!formData.studentNumber?.trim()) {
        setError('Enter your existing student ID to continue.')
        return
      }

      if (!isValidStudentNumber(formData.studentNumber.trim())) {
        setError('Enter your student ID in the YYYY-NNNN format, for example 2023-0319.')
        return
      }

      try {
        setLoading(true)
        const studentNumber = await saveOwnStudentNumberForEnrollment(
          profile.user_id,
          formData.studentNumber.trim()
        )
        setFormData((previous) => ({ ...previous, studentNumber }))
        setStudentIdSaved(true)
      } catch (saveError) {
        console.error('Error saving student ID:', saveError)
        setError(
          saveError instanceof Error
            ? saveError.message
            : 'Could not save your student ID. Please try again.'
        )
        return
      } finally {
        setLoading(false)
      }
    }

    // Persist each validated application step before moving on.
    if (currentStep === 2 || currentStep === 3) {
      const saved = await saveProgress()
      if (!saved) return
    }

    if (currentStep < TOTAL_STEPS) {
      setCurrentStep(currentStep + 1)
      window.scrollTo(0, 0)
    } else {
      // Last step, save and navigate to requirements
      const saved = await saveProgress()
      if (!saved) return
      navigate('/student/requirements')
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
      window.scrollTo(0, 0)
    }
  }

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return Boolean(
          formData.studentClassification &&
          (!['old', 'returning'].includes(formData.studentClassification) ||
            formData.studentNumber?.trim())
        )
      case 2:
        return !!(
          formData.studentClassification &&
          formData.academicStanding &&
          formData.academicYearId &&
          formData.semesterId &&
          formData.programId &&
          formData.yearLevelId
        )
      case 3:
        return !!(
          formData.indigenousMembership &&
          formData.fourPsMembership &&
          (formData.indigenousMembership !== 'yes' || formData.indigenousGroup?.trim()) &&
          (formData.fourPsMembership !== 'yes' || formData.fourPsInclusiveYears?.trim()) &&
          formData.parentGuardianName &&
          formData.parentGuardianRelationship &&
          formData.parentGuardianContact &&
          formData.parentGuardianAddress &&
          formData.emergencyContactName &&
          formData.emergencyContactNumber
        )
      case 4:
        return [
          [
            formData.elementaryPrimarySchool,
            formData.elementaryPrimaryInclusiveYears,
          ],
          [
            formData.elementaryIntermediateSchool,
            formData.elementaryIntermediateAddress,
            formData.elementaryIntermediateInclusiveYears,
          ],
          [
            formData.juniorHighSchool,
            formData.juniorHighAddress,
            formData.juniorHighInclusiveYears,
          ],
          [
            formData.seniorHighSchool,
            formData.seniorHighAddress,
            formData.seniorHighInclusiveYears,
          ],
        ].every((schoolFields) => {
          const hasAnyValue = schoolFields.some((value) => Boolean(value?.trim()))
          return !hasAnyValue || schoolFields.every((value) => Boolean(value?.trim()))
        })
      default:
        return false
    }
  }

  const saveProgress = async (): Promise<boolean> => {
    if (!profile || !('student_number' in profile)) return false

    try {
      setLoading(true)

      if (!formData.studentClassification || !formData.academicStanding) {
        throw new Error('Choose your student classification and academic standing before continuing.')
      }

      const applicationData = {
        student_classification: formData.studentClassification,
        academic_standing: formData.academicStanding,
        academic_year_id: formData.academicYearId,
        semester_id: formData.semesterId,
        program_id: formData.programId,
        year_level_id: formData.yearLevelId,
        major: formData.major,
        previous_school: formData.previousSchool,
        previous_course: formData.previousCourse,
        previous_student_number: formData.previousStudentNumber,
        parent_guardian_name: formData.parentGuardianName,
        parent_guardian_relationship: formData.parentGuardianRelationship,
        parent_guardian_contact: formData.parentGuardianContact,
        parent_guardian_address: formData.parentGuardianAddress,
        emergency_contact_name: formData.emergencyContactName,
        emergency_contact_number: formData.emergencyContactNumber,
        permanent_address: formData.permanentAddress,
        religion: formData.religion,
        place_of_birth: formData.placeOfBirth,
        parents: formData.parents,
        is_indigenous: formData.indigenousMembership === ''
          ? null
          : formData.indigenousMembership === 'yes',
        indigenous_group: formData.indigenousMembership === 'yes'
          ? formData.indigenousGroup
          : null,
        is_4ps_member: formData.fourPsMembership === ''
          ? null
          : formData.fourPsMembership === 'yes',
        four_ps_inclusive_years: formData.fourPsMembership === 'yes'
          ? formData.fourPsInclusiveYears
          : null,
        previous_school_name: formData.previousSchoolName,
        previous_school_address: formData.previousSchoolAddress,
        last_year_level: formData.lastYearLevel,
        previous_academic_year: formData.previousAcademicYear,
        elementary_primary_school: formData.elementaryPrimarySchool,
        elementary_primary_inclusive_years: formData.elementaryPrimaryInclusiveYears,
        college_last_attended: formData.collegeLastAttended,
        remarks_honor: formData.remarksHonor,
        elementary_intermediate_school: formData.elementaryIntermediateSchool,
        elementary_intermediate_address: formData.elementaryIntermediateAddress,
        elementary_intermediate_inclusive_years:
          formData.elementaryIntermediateInclusiveYears,
        junior_high_school: formData.juniorHighSchool,
        junior_high_address: formData.juniorHighAddress,
        junior_high_inclusive_years: formData.juniorHighInclusiveYears,
        senior_high_school: formData.seniorHighSchool,
        senior_high_address: formData.seniorHighAddress,
        senior_high_inclusive_years: formData.seniorHighInclusiveYears,
      }

      if (
        ['old', 'returning'].includes(formData.studentClassification) &&
        !profile.student_number
      ) {
        const existingStudentNumber = formData.studentNumber?.trim()
        if (!existingStudentNumber || !isValidStudentNumber(existingStudentNumber)) {
          throw new Error('Enter your existing student ID in the YYYY-NNNN format, for example 2023-0319.')
        }

        const savedStudentNumber = await saveOwnStudentNumberForEnrollment(
          profile.user_id,
          existingStudentNumber
        )
        setFormData((previous) => ({ ...previous, studentNumber: savedStudentNumber }))
      }

      if (!applicationId) {
        const newApp = await createEnrollmentApplication({
          student_id: profile.id,
          ...applicationData,
        })
        setApplicationId(newApp.id)
      } else {
        await updateEnrollmentApplication(applicationId, applicationData)
      }

      if (
        ['new', 'transferee'].includes(formData.studentClassification) &&
        !profile.student_number
      ) {
        const studentNumber = await assignStudentNumberForEnrollment()
        setFormData(prev => ({ ...prev, studentNumber }))
      }

      await refetch()
      return true
    } catch (err: any) {
      console.error('Error saving enrollment progress:', err)
      setError(err.message || 'Failed to save progress')
      return false
    } finally {
      setLoading(false)
    }
  }

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <Step1StudentInfo
            formData={formData}
            updateFormData={updateFormData}
            canEnterExistingStudentId={Boolean(
              profile &&
                'student_number' in profile &&
                ['old', 'returning'].includes(profile.student_classification || '') &&
                !profile.student_number &&
                !studentIdSaved
            )}
          />
        )
      case 2:
        return <Step2AcademicInfo formData={formData} updateFormData={updateFormData} />
      case 3:
        return <Step3ParentGuardianInfo formData={formData} updateFormData={updateFormData} />
      case 4:
        return <Step4EducationalBackground formData={formData} updateFormData={updateFormData} />
      default:
        return null
    }
  }

  return (
    <StudentLayout currentApplication={currentApplication}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">Enrollment Application</h1>
          <p className="text-gray-600">
            Complete all required information to process your enrollment
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex items-center flex-1">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                    step < currentStep
                      ? 'bg-green-500 border-green-500 text-white'
                      : step === currentStep
                      ? 'bg-primary-600 border-primary-600 text-white'
                      : 'bg-white border-gray-300 text-gray-500'
                  }`}
                >
                  {step < currentStep ? (
                    <CheckCircle className="w-6 h-6" />
                  ) : (
                    <span className="font-semibold">{step}</span>
                  )}
                </div>
                {step < 4 && (
                  <div
                    className={`flex-1 h-1 mx-2 ${
                      step < currentStep ? 'bg-green-500' : 'bg-gray-300'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1 text-center">
            <span className="text-[10px] leading-tight text-gray-600 sm:text-xs">Student Info</span>
            <span className="text-[10px] leading-tight text-gray-600 sm:text-xs">Academic Info</span>
            <span className="text-[10px] leading-tight text-gray-600 sm:text-xs">Personal / Family</span>
            <span className="text-[10px] leading-tight text-gray-600 sm:text-xs">Background</span>
          </div>
        </div>

        {/* Floating error alert stays visible while students scroll the form. */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="pointer-events-none fixed inset-x-0 top-3 z-[60] px-3 pt-[env(safe-area-inset-top)] sm:px-6"
          >
            <div className="pointer-events-auto mx-auto max-w-4xl shadow-lg">
              <Alert variant="error" message={error} onClose={() => setError('')} />
            </div>
          </div>
        )}

        {/* Form Content */}
        <Card>
          {renderStep()}
        </Card>

        {/* Navigation Buttons */}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button
            variant="secondary"
            onClick={handleBack}
            icon={ChevronLeft}
            disabled={currentStep === 1 || loading}
            className="w-full sm:w-auto"
          >
            Back
          </Button>
          <Button
            variant="primary"
            onClick={handleNext}
            icon={ChevronRight}
            loading={loading}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            {currentStep === TOTAL_STEPS ? 'Save & Continue' : 'Next'}
          </Button>
        </div>
      </div>
    </StudentLayout>
  )
}
