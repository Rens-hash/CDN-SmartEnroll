import React, { useEffect, useState } from 'react'
import { Input } from '../../common/Input'
import { Select } from '../../common/Select'
import { Loading } from '../../common/Loading'
import { EnrollmentFormData } from '../../../pages/student/EnrollmentForm'
import { 
  getActivePrograms, 
  getYearLevels, 
  getSemesters,
  getActiveAcademicYear 
} from '../../../services/academicService'
import { Program, YearLevel, Semester, AcademicYear } from '../../../types'

interface Step2Props {
  formData: EnrollmentFormData
  updateFormData: (updates: Partial<EnrollmentFormData>) => void
}

export const Step2AcademicInfo: React.FC<Step2Props> = ({ formData, updateFormData }) => {
  const [programs, setPrograms] = useState<Program[]>([])
  const [yearLevels, setYearLevels] = useState<YearLevel[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [academicYear, setAcademicYear] = useState<AcademicYear | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [programsData, yearLevelsData, semestersData, academicYearData] = await Promise.all([
          getActivePrograms(),
          getYearLevels(),
          getSemesters(),
          getActiveAcademicYear(),
        ])

        setPrograms(programsData)
        setYearLevels(yearLevelsData)
        setSemesters(semestersData)
        setAcademicYear(academicYearData)

        // Auto-set academic year if not set
        if (!formData.academicYearId && academicYearData) {
          updateFormData({ academicYearId: academicYearData.id })
        }
      } catch (error) {
        console.error('Error fetching academic data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return <Loading message="Loading academic information..." />
  }

  const showTransfereeFields = formData.studentClassification === 'transferee' || formData.studentClassification === 'returning'

  return (
    <div>
      <h3 className="text-xl font-semibold text-gray-900 mb-6">Academic Information</h3>
      
      <div className="space-y-4">
        {/* Student Classification */}
        <Select
          label="Student Classification"
          value={formData.studentClassification}
          onChange={(e) => updateFormData({ studentClassification: e.target.value as any })}
          required
          options={[
            { value: 'new', label: 'New Student' },
            { value: 'old', label: 'Continuing Student (Old Student)' },
            { value: 'transferee', label: 'Transferee' },
            { value: 'returning', label: 'Returning Student' },
          ]}
        />
        <p className="text-sm text-gray-500">
          New and transferee students are assigned a school ID when they continue. Continuing and returning students keep their existing ID; enter it below if it is missing from your profile.
        </p>

        {['old', 'returning'].includes(formData.studentClassification) && !formData.studentNumber && (
          <Input
            label="Existing Student ID"
            value={formData.studentNumber || ''}
            onChange={(e) => updateFormData({ studentNumber: e.target.value.trim() })}
            placeholder="e.g., 2024-0123"
            pattern="\d{4}-\d{4}"
            maxLength={9}
            required
            helperText="Enter the student ID issued by Colegio de Naujan (format: YYYY-NNNN)."
          />
        )}

        {/* Academic Year */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Academic Year <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={academicYear ? `${academicYear.year_start}-${academicYear.year_end}` : ''}
            disabled
            className="input bg-gray-50"
          />
          <p className="mt-1 text-xs text-gray-500">
            {academicYear
              ? 'Current active academic year'
              : 'No active academic year is set. Please contact the registrar.'}
          </p>
        </div>

        {/* Semester */}
        <Select
          label="Semester"
          value={formData.semesterId}
          onChange={(e) => updateFormData({ semesterId: e.target.value })}
          required
          options={semesters.map(sem => ({
            value: sem.id,
            label: sem.name,
          }))}
        />

        {/* Program */}
        <Select
          label="Program / Course"
          value={formData.programId}
          onChange={(e) => updateFormData({ programId: e.target.value })}
          required
          options={programs.map(prog => ({
            value: prog.id,
            label: `${prog.name} (${prog.code})`,
          }))}
        />

        {/* Year Level */}
        <Select
          label="Year Level"
          value={formData.yearLevelId}
          onChange={(e) => updateFormData({ yearLevelId: e.target.value })}
          required
          options={yearLevels.map(level => ({
            value: level.id,
            label: level.name,
          }))}
        />

        {/* Previous School Information (for transferees and returning students) */}
        {showTransfereeFields && (
          <div className="border-t pt-4 mt-6">
            <h4 className="font-medium text-gray-900 mb-4">Previous School Information</h4>
            
            <div className="space-y-4">
              <Input
                label="Previous School"
                value={formData.previousSchool || ''}
                onChange={(e) => updateFormData({ previousSchool: e.target.value })}
                placeholder="Name of previous institution"
              />

              <Input
                label="Previous Course/Program"
                value={formData.previousCourse || ''}
                onChange={(e) => updateFormData({ previousCourse: e.target.value })}
                placeholder="Course you were previously enrolled in"
              />

              <Input
                label="Previous Student Number"
                value={formData.previousStudentNumber || ''}
                onChange={(e) => updateFormData({ previousStudentNumber: e.target.value })}
                placeholder="Your student ID at previous institution"
              />
            </div>
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
          <p className="text-sm text-blue-800">
            <strong>Important:</strong> Make sure to select the correct program and year level. This information determines your required subjects and curriculum.
          </p>
        </div>
      </div>
    </div>
  )
}
