import React from 'react'
import { Input } from '../../common/Input'
import { EnrollmentFormData } from '../../../pages/student/EnrollmentForm'
import { formatDate } from '../../../utils/format'

interface Step1Props {
  formData: EnrollmentFormData
  updateFormData: (updates: Partial<EnrollmentFormData>) => void
}

export const Step1StudentInfo: React.FC<Step1Props> = ({ formData }) => {
  return (
    <div>
      <h3 className="text-xl font-semibold text-gray-900 mb-6">Student Information</h3>
      <p className="text-sm text-gray-600 mb-6">
        Your personal information from your profile. If you need to update any information, please contact the registrar's office.
      </p>

      <div className="space-y-4">
        <Input
          label="Student Number"
          value={formData.studentNumber || ''}
          placeholder="Assigned after selecting your student classification"
          disabled
        />
        {!formData.studentNumber && (
          <p className="text-sm text-gray-500">
            New and transferee students receive a new school ID when they continue. Continuing and returning students use their existing ID.
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="First Name"
            value={formData.firstName}
            disabled
          />
          <Input
            label="Middle Name"
            value={formData.middleName || ''}
            disabled
          />
          <Input
            label="Last Name"
            value={formData.lastName}
            disabled
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Date of Birth"
            type="date"
            value={formData.dateOfBirth}
            disabled
          />
          <Input
            label="Gender"
            value={formData.gender}
            disabled
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Civil Status"
            value={formData.civilStatus}
            disabled
          />
          <Input
            label="Nationality"
            value={formData.nationality}
            disabled
          />
        </div>

        <div className="border-t pt-4 mt-4">
          <h4 className="font-medium text-gray-900 mb-4">Contact Information</h4>
          
          <div className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              value={formData.email}
              disabled
            />

            <Input
              label="Contact Number"
              value={formData.contactNumber}
              disabled
            />

            <Input
              label="Complete Address"
              value={formData.address}
              disabled
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="City/Municipality"
                value={formData.city}
                disabled
              />
              <Input
                label="Province"
                value={formData.province}
                disabled
              />
              <Input
                label="Postal Code"
                value={formData.postalCode || ''}
                disabled
              />
            </div>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> If any of the information above is incorrect, please contact the registrar's office to update your profile before continuing with enrollment.
          </p>
        </div>
      </div>
    </div>
  )
}
