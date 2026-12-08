import React from 'react'
import { Input } from '../../common/Input'
import { Select } from '../../common/Select'
import { EnrollmentFormData } from '../../../pages/student/EnrollmentForm'

interface Step3Props {
  formData: EnrollmentFormData
  updateFormData: (updates: Partial<EnrollmentFormData>) => void
}

export const Step3ParentGuardianInfo: React.FC<Step3Props> = ({ formData, updateFormData }) => {
  return (
    <div>
      <h3 className="text-xl font-semibold text-gray-900 mb-6">Personal and Family Information</h3>
      
      <div className="space-y-6">
        <div>
          <h4 className="font-medium text-gray-900 mb-4">Additional Personal Information</h4>
          <div className="space-y-4">
            <Input
              label="Permanent Address"
              value={formData.permanentAddress || ''}
              onChange={(e) => updateFormData({ permanentAddress: e.target.value })}
              placeholder="Permanent home address"
            />
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="Religion"
                value={formData.religion || ''}
                onChange={(e) => updateFormData({ religion: e.target.value })}
              />
              <Input
                label="Place of Birth"
                value={formData.placeOfBirth || ''}
                onChange={(e) => updateFormData({ placeOfBirth: e.target.value })}
              />
            </div>
            <Input
              label="Parents"
              value={formData.parents || ''}
              onChange={(e) => updateFormData({ parents: e.target.value })}
              placeholder="Parent names"
              helperText="You may provide both parents' names."
            />
          </div>
        </div>

        <div className="border-t pt-6">
          <h4 className="font-medium text-gray-900 mb-4">Community and Assistance Programs</h4>
          <div className="space-y-4">
            <Select
              label="Are you a member of an Indigenous group?"
              value={formData.indigenousMembership}
              onChange={(e) => {
                const value = e.target.value as '' | 'yes' | 'no'
                updateFormData({
                  indigenousMembership: value,
                  indigenousGroup: value === 'yes' ? formData.indigenousGroup : '',
                })
              }}
              required
              options={[
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
              ]}
            />
            {formData.indigenousMembership === 'yes' && (
              <Input
                label="Indigenous Group"
                value={formData.indigenousGroup || ''}
                onChange={(e) => updateFormData({ indigenousGroup: e.target.value })}
                required
                placeholder="Name of Indigenous group"
              />
            )}

            <Select
              label="Are you a member of the Pantawid Pamilyang Pilipino Program (4Ps)?"
              value={formData.fourPsMembership}
              onChange={(e) => {
                const value = e.target.value as '' | 'yes' | 'no'
                updateFormData({
                  fourPsMembership: value,
                  fourPsInclusiveYears: value === 'yes' ? formData.fourPsInclusiveYears : '',
                })
              }}
              required
              options={[
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
              ]}
            />
            {formData.fourPsMembership === 'yes' && (
              <Input
                label="4Ps Inclusive Years"
                value={formData.fourPsInclusiveYears || ''}
                onChange={(e) => updateFormData({ fourPsInclusiveYears: e.target.value })}
                required
                placeholder="e.g., 2018-2024"
              />
            )}
          </div>
        </div>

        <div className="border-t pt-6">
          <h4 className="font-medium text-gray-900 mb-4">Parent or Guardian Contact</h4>

          <div className="space-y-4">
            <Input
              label="Parent / Guardian Name"
              value={formData.parentGuardianName}
              onChange={(e) => updateFormData({ parentGuardianName: e.target.value })}
              required
              placeholder="Full name"
            />

            <Select
              label="Relationship"
              value={formData.parentGuardianRelationship}
              onChange={(e) => updateFormData({ parentGuardianRelationship: e.target.value })}
              required
              options={[
                { value: 'Father', label: 'Father' },
                { value: 'Mother', label: 'Mother' },
                { value: 'Guardian', label: 'Guardian' },
                { value: 'Spouse', label: 'Spouse' },
                { value: 'Sibling', label: 'Sibling' },
                { value: 'Other', label: 'Other' },
              ]}
            />

            <Input
              label="Contact Number"
              value={formData.parentGuardianContact}
              onChange={(e) => updateFormData({ parentGuardianContact: e.target.value })}
              required
              placeholder="09XX XXX XXXX"
              helperText="Mobile number for parent/guardian"
            />

            <Input
              label="Address"
              value={formData.parentGuardianAddress}
              onChange={(e) => updateFormData({ parentGuardianAddress: e.target.value })}
              required
              placeholder="Complete address"
              helperText="Where can we reach your parent/guardian"
            />
          </div>
        </div>

        {/* Emergency Contact Section */}
        <div className="border-t pt-6">
          <h4 className="font-medium text-gray-900 mb-4">Emergency Contact</h4>
          <p className="text-sm text-gray-600 mb-4">
            Please provide an alternative emergency contact person (can be the same as parent/guardian or someone else)
          </p>
          
          <div className="space-y-4">
            <Input
              label="Emergency Contact Person"
              value={formData.emergencyContactName}
              onChange={(e) => updateFormData({ emergencyContactName: e.target.value })}
              required
              placeholder="Full name"
            />

            <Input
              label="Emergency Contact Number"
              value={formData.emergencyContactNumber}
              onChange={(e) => updateFormData({ emergencyContactNumber: e.target.value })}
              required
              placeholder="09XX XXX XXXX"
              helperText="Mobile number to call in case of emergency"
            />
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-sm text-yellow-800">
            <strong>Privacy Notice:</strong> This information will be kept confidential and will only be used for official school purposes and emergency situations.
          </p>
        </div>
      </div>
    </div>
  )
}
