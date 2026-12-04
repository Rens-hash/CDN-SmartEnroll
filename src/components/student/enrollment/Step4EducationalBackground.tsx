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
