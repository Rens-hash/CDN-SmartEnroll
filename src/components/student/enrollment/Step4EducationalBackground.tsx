import React from 'react'
import { Input } from '../../common/Input'
import { EnrollmentFormData } from '../../../pages/student/EnrollmentForm'

interface Step4Props {
  formData: EnrollmentFormData
  updateFormData: (updates: Partial<EnrollmentFormData>) => void
}

export const Step4EducationalBackground: React.FC<Step4Props> = ({ formData, updateFormData }) => {
  const isTransfereeOrReturning = 
    formData.studentClassification === 'transferee' || 
    formData.studentClassification === 'returning'

  return (
    <div>
      <h3 className="text-xl font-semibold text-gray-900 mb-6">Educational Background</h3>
      <p className="text-sm text-gray-600 mb-6">
        {isTransfereeOrReturning 
          ? 'Please provide information about your previous educational institution.'
          : 'If applicable, provide information about your previous school. This information helps us understand your academic history.'}
      </p>
      
      <div className="space-y-4">
        <div className="space-y-6">
          <div className="rounded-lg border border-gray-200 p-4">
            <h5 className="font-medium text-gray-900 mb-3">Elementary School - Primary</h5>
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="School Name"
                value={formData.elementaryPrimarySchool || ''}
                onChange={(event) =>
                  updateFormData({ elementaryPrimarySchool: event.target.value })
                }
              />
              <Input
                label="Inclusive Years"
                value={formData.elementaryPrimaryInclusiveYears || ''}
                onChange={(event) =>
                  updateFormData({ elementaryPrimaryInclusiveYears: event.target.value })
                }
                placeholder="e.g., 2010-2016"
              />
            </div>
          </div>

          <div>
            <h4 className="font-medium text-gray-900 mb-2">School History</h4>
            <p className="text-sm text-gray-600 mb-4">
              For each school you provide, enter its name, address, and inclusive years.
              Leave all three fields blank if the school is not applicable.
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <h5 className="font-medium text-gray-900 mb-3">Elementary School - Intermediate</h5>
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="School Name"
                value={formData.elementaryIntermediateSchool || ''}
                onChange={(event) =>
                  updateFormData({ elementaryIntermediateSchool: event.target.value })
                }
              />
              <Input
                label="Inclusive Years"
                value={formData.elementaryIntermediateInclusiveYears || ''}
                onChange={(event) =>
                  updateFormData({ elementaryIntermediateInclusiveYears: event.target.value })
                }
                placeholder="e.g., 2016-2020"
              />
              <Input
                label="School Address"
                value={formData.elementaryIntermediateAddress || ''}
                onChange={(event) =>
                  updateFormData({ elementaryIntermediateAddress: event.target.value })
                }
                className="md:col-span-2"
              />
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <h5 className="font-medium text-gray-900 mb-3">College Last Attended</h5>
            <Input
              label="College / Institution"
              value={formData.collegeLastAttended || ''}
              onChange={(event) => updateFormData({ collegeLastAttended: event.target.value })}
            />
          </div>

          <Input
            label="Remarks / Honors"
            value={formData.remarksHonor || ''}
            onChange={(event) => updateFormData({ remarksHonor: event.target.value })}
          />

          <div className="rounded-lg border border-gray-200 p-4">
            <h5 className="font-medium text-gray-900 mb-3">Junior High School</h5>
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="School Name"
                value={formData.juniorHighSchool || ''}
                onChange={(event) => updateFormData({ juniorHighSchool: event.target.value })}
              />
              <Input
                label="Inclusive Years"
                value={formData.juniorHighInclusiveYears || ''}
                onChange={(event) =>
                  updateFormData({ juniorHighInclusiveYears: event.target.value })
                }
                placeholder="e.g., 2020-2024"
              />
              <Input
                label="School Address"
                value={formData.juniorHighAddress || ''}
                onChange={(event) => updateFormData({ juniorHighAddress: event.target.value })}
                className="md:col-span-2"
              />
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <h5 className="font-medium text-gray-900 mb-3">Senior High School</h5>
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="School Name"
                value={formData.seniorHighSchool || ''}
                onChange={(event) => updateFormData({ seniorHighSchool: event.target.value })}
              />
              <Input
                label="Inclusive Years"
                value={formData.seniorHighInclusiveYears || ''}
                onChange={(event) =>
                  updateFormData({ seniorHighInclusiveYears: event.target.value })
                }
                placeholder="e.g., 2024-2026"
              />
              <Input
                label="School Address"
                value={formData.seniorHighAddress || ''}
                onChange={(event) => updateFormData({ seniorHighAddress: event.target.value })}
                className="md:col-span-2"
              />
            </div>
          </div>
        </div>

        <Input
          label="Previous School Name"
          value={formData.previousSchoolName || ''}
          onChange={(e) => updateFormData({ previousSchoolName: e.target.value })}
          required={isTransfereeOrReturning}
          placeholder="Name of previous school or institution"
          helperText={isTransfereeOrReturning ? 'Required for transferees' : 'Optional'}
        />

        <Input
          label="Previous School Address"
          value={formData.previousSchoolAddress || ''}
          onChange={(e) => updateFormData({ previousSchoolAddress: e.target.value })}
          placeholder="Complete address of previous school"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Last Year Level Attended"
            value={formData.lastYearLevel || ''}
            onChange={(e) => updateFormData({ lastYearLevel: e.target.value })}
            placeholder="e.g., Grade 12, 3rd Year College"
            helperText="Last grade/year completed"
          />

          <Input
            label="Previous Academic Year"
            value={formData.previousAcademicYear || ''}
            onChange={(e) => updateFormData({ previousAcademicYear: e.target.value })}
            placeholder="e.g., 2023-2024"
            helperText="Year when you last attended"
          />
        </div>

        {formData.studentClassification === 'new' && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-6">
            <p className="text-sm text-green-800">
              <strong>For New Students:</strong> These fields are optional. You can leave them blank if not applicable. You'll need to submit your Form 137/138 or transcript of records as part of your requirements.
            </p>
          </div>
        )}

        {formData.studentClassification === 'old' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
            <p className="text-sm text-blue-800">
              <strong>For Continuing Students:</strong> These fields are optional. Your previous enrollment records are already on file. Make sure to submit your clearance and grades from the previous semester.
            </p>
          </div>
        )}

        {isTransfereeOrReturning && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-6">
            <p className="text-sm text-yellow-800">
              <strong>Important for Transferees/Returning Students:</strong> Please ensure this information matches your official documents. You'll need to submit your Transcript of Records and Certificate of Transfer Credentials (if applicable) during the requirements upload step.
            </p>
          </div>
        )}

        <div className="bg-primary-50 border border-primary-200 rounded-lg p-4 mt-6">
          <p className="text-sm text-primary-800">
            <strong>Next Steps:</strong> After completing this form, you'll be able to upload your required documents and select your subjects for this semester.
          </p>
        </div>
      </div>
    </div>
  )
}
