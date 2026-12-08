import React from 'react'
import { CheckCircle, Circle } from 'lucide-react'
import { EnrollmentStatus } from '../../types'

interface ProgressStep {
  id: number
  title: string
  status: 'completed' | 'current' | 'pending'
}

interface EnrollmentProgressTrackerProps {
  currentStatus: EnrollmentStatus
  hasRequiredDocuments: boolean
  hasSelectedSubjects: boolean
}

export const EnrollmentProgressTracker: React.FC<EnrollmentProgressTrackerProps> = ({
  currentStatus,
  hasRequiredDocuments,
  hasSelectedSubjects,
}) => {
  const getSteps = (): ProgressStep[] => {
    const baseSteps: ProgressStep[] = [
      { id: 1, title: 'Account Registration', status: 'completed' as const },
      { id: 2, title: 'Student Information', status: 'pending' as const },
      { id: 3, title: 'Academic Information', status: 'pending' as const },
      { id: 4, title: 'Requirements Submission', status: 'pending' as const },
      { id: 5, title: 'Subject Selection', status: 'pending' as const },
      { id: 6, title: 'Application Review', status: 'pending' as const },
      { id: 7, title: 'Enrollment Confirmation', status: 'pending' as const },
    ]

    // Update status based on enrollment status
    if (currentStatus === 'not_started') {
      return baseSteps
    }

    if (currentStatus === 'in_progress') {
      baseSteps[1].status = 'completed'
      baseSteps[2].status = 'completed'
      
      if (hasRequiredDocuments) {
        baseSteps[3].status = 'completed'
      } else {
        baseSteps[3].status = 'current'
      }

      if (hasSelectedSubjects && hasRequiredDocuments) {
        baseSteps[4].status = 'completed'
      } else if (hasRequiredDocuments) {
        baseSteps[4].status = 'current'
      }
    }

    if (['submitted', 'under_review', 'requirements_incomplete'].includes(currentStatus)) {
      baseSteps[1].status = 'completed'
      baseSteps[2].status = 'completed'
      baseSteps[3].status = 'completed'
      baseSteps[4].status = 'completed'
      baseSteps[5].status = 'current'
    }

    if (currentStatus === 'for_revision') {
      baseSteps[1].status = 'completed'
      baseSteps[2].status = 'completed'
      baseSteps[3].status = 'current'
      baseSteps[4].status = 'pending'
      baseSteps[5].status = 'pending'
    }

    if (['approved', 'officially_enrolled'].includes(currentStatus)) {
      baseSteps[1].status = 'completed'
      baseSteps[2].status = 'completed'
      baseSteps[3].status = 'completed'
      baseSteps[4].status = 'completed'
      baseSteps[5].status = 'completed'
      
      if (currentStatus === 'officially_enrolled') {
        baseSteps[6].status = 'completed'
      } else {
        baseSteps[6].status = 'current'
      }
    }

    return baseSteps
  }

  const steps = getSteps()

  return (
    <div className="space-y-3">
      {steps.map((step) => (
        <div key={step.id} className="flex items-center space-x-3">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center ${
              step.status === 'completed'
                ? 'bg-green-500 text-white'
                : step.status === 'current'
                ? 'bg-primary-500 text-white'
                : 'bg-gray-200 text-gray-600'
            }`}
          >
            {step.status === 'completed' ? (
              <CheckCircle className="w-5 h-5" />
            ) : step.status === 'current' ? (
              <Circle className="w-5 h-5 fill-current" />
            ) : (
              <span className="text-sm font-medium">{step.id}</span>
            )}
          </div>
          <span
            className={
              step.status === 'completed'
                ? 'text-gray-900 font-medium'
                : step.status === 'current'
                ? 'text-primary-600 font-medium'
                : 'text-gray-500'
            }
          >
            {step.title}
          </span>
        </div>
      ))}
    </div>
  )
}
