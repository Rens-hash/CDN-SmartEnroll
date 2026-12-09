import { useState, useEffect } from 'react'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { Card } from '../../components/common/Card'
import { ClickableTableRow } from '../../components/common/ClickableTableRow'
import { Button } from '../../components/common/Button'
import { Input } from '../../components/common/Input'
import { Badge } from '../../components/common/Badge'
import { Loading } from '../../components/common/Loading'
import { Alert } from '../../components/common/Alert'
import { getAllProgramsWithDepartments } from '../../services/academicService'
import {
  getAllSubjects,
  getSubjectProgramLinks,
  createSubject,
  updateSubject,
  deleteSubject,
  toggleSubjectStatus,
} from '../../services/subjectService'
import { Plus, Edit, Trash2, CheckCircle, XCircle, X, BookOpen } from 'lucide-react'
import { formatUnits } from '../../utils/format'

export default function SubjectManagementPage() {
  const [subjects, setSubjects] = useState<any[]>([])
  const [programs, setPrograms] = useState<any[]>([])
  const [subjectProgramIds, setSubjectProgramIds] = useState<Record<string, string[]>>({})
  const [programFilter, setProgramFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [selectedSubject, setSelectedSubject] = useState<any>(null)
  const [processing, setProcessing] = useState(false)

  const [formData, setFormData] = useState({
    code: '',
    description: '',
    lecture_units: 3,
    lab_units: 0,
    is_active: true,
  })

  useEffect(() => {
    loadSubjects()
  }, [])

  const loadSubjects = async () => {
    try {
      setLoading(true)
      const [subjectsData, programsData, programLinks] = await Promise.all([
        getAllSubjects(),
        getAllProgramsWithDepartments(),
        getSubjectProgramLinks(),
      ])
      const programIdsBySubject: Record<string, string[]> = {}
      programLinks.forEach(({ subjectId, programId }) => {
        const subjectPrograms = programIdsBySubject[subjectId] || []
        if (!subjectPrograms.includes(programId)) {
          subjectPrograms.push(programId)
        }
        programIdsBySubject[subjectId] = subjectPrograms
      })

      setSubjects(subjectsData)
      setPrograms(programsData)
      setSubjectProgramIds(programIdsBySubject)
    } catch (err: any) {
      setError(err.message || 'Failed to load subjects')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditMode(false)
    setSelectedSubject(null)
    setFormData({
      code: '',
      description: '',
      lecture_units: 3,
      lab_units: 0,
      is_active: true,
    })
    setModalOpen(true)
  }

  const handleEdit = (subject: any) => {
    setEditMode(true)
    setSelectedSubject(subject)
    setFormData({
      code: subject.code,
      description: subject.description,
      lecture_units: subject.lecture_units,
      lab_units: subject.lab_units,
      is_active: subject.is_active,
    })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!formData.code || !formData.description) {
      setError('Code and description are required')
      return
    }

    try {
      setProcessing(true)
      setError('')

      if (editMode && selectedSubject) {
        await updateSubject(selectedSubject.id, formData)
        setSuccess('Subject updated successfully')
      } else {
        await createSubject(formData)
        setSuccess('Subject created successfully')
      }

      setModalOpen(false)
      await loadSubjects()
    } catch (err: any) {
      setError(err.message || 'Failed to save subject')
    } finally {
      setProcessing(false)
    }
  }

  const handleDelete = async (subject: any) => {
    if (!confirm(`Delete subject "${subject.code}"? This cannot be undone.`)) return

    try {
      setProcessing(true)
      await deleteSubject(subject.id)
      setSuccess('Subject deleted successfully')
      await loadSubjects()
    } catch (err: any) {
      setError(err.message || 'Failed to delete subject')
    } finally {
      setProcessing(false)
    }
  }

  const handleToggleStatus = async (subject: any) => {
    try {
      await toggleSubjectStatus(subject.id, !subject.is_active)
      setSuccess(`Subject ${subject.is_active ? 'deactivated' : 'activated'}`)
      await loadSubjects()
    } catch (err: any) {
      setError(err.message || 'Failed to update status')
    }
  }

  const visibleSubjects = programFilter
    ? subjects.filter((subject) =>
        subjectProgramIds[subject.id]?.includes(programFilter)
      )
    : subjects

  return (
    <AdminLayout>
      <div>
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              Subject Management
            </h1>
            <p className="text-gray-600">
              Manage course subjects and units
            </p>
          </div>
          <Button variant="primary" icon={Plus} onClick={handleCreate} className="w-full sm:w-auto">
            Add Subject
          </Button>
        </div>

        {error && <Alert variant="error" message={error} onClose={() => setError('')} className="mb-6" />}
        {success && <Alert variant="success" message={success} onClose={() => setSuccess('')} className="mb-6" />}

        <div className="mb-6 max-w-sm">
          <label htmlFor="subject-program-filter" className="mb-1 block text-sm font-medium text-gray-700">
            Filter subjects by program
          </label>
          <select
            id="subject-program-filter"
            className="input"
            value={programFilter}
            onChange={(event) => setProgramFilter(event.target.value)}
          >
            <option value="">All Programs</option>
            {programs.map((program) => (
              <option key={program.id} value={program.id}>
                {program.code} - {program.name}
              </option>
            ))}
          </select>
        </div>

        <Card>
          {loading ? (
            <Loading message="Loading subjects..." />
          ) : subjects.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">No subjects configured</p>
              <Button variant="primary" icon={Plus} onClick={handleCreate}>
                Add First Subject
              </Button>
            </div>
          ) : visibleSubjects.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                No subjects are linked to this program through a curriculum or class schedule.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Code</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Lecture Units</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Lab Units</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Units</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {visibleSubjects.map((subject) => (
                    <ClickableTableRow
                      key={subject.id}
                      onOpen={() => handleEdit(subject)}
                      ariaLabel={`View subject details for ${subject.code}`}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-6 py-4">
                        <span className="text-sm font-mono font-medium text-gray-900">{subject.code}</span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-gray-900">{subject.description}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{subject.lecture_units}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{subject.lab_units}</td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium text-gray-900">
                          {formatUnits(subject.total_units)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={subject.is_active ? 'success' : 'danger'}>
                          {subject.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEdit(subject)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(subject)}
                            className={subject.is_active ? "text-orange-600 hover:text-orange-900" : "text-green-600 hover:text-green-900"}
                            title={subject.is_active ? 'Deactivate' : 'Activate'}
                          >
                            {subject.is_active ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => handleDelete(subject)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </ClickableTableRow>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Create/Edit Modal */}
        {modalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  {editMode ? 'Edit Subject' : 'Add Subject'}
                </h3>
                <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <Input
                  label="Subject Code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  required
                  placeholder="e.g., CS101"
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    rows={2}
                    placeholder="e.g., Introduction to Computer Science"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    type="number"
                    label="Lecture Units"
                    value={formData.lecture_units}
                    onChange={(e) => setFormData({ ...formData, lecture_units: parseFloat(e.target.value) })}
                    required
                    min={0}
                    step={0.5}
                  />
                  <Input
                    type="number"
                    label="Lab Units"
                    value={formData.lab_units}
                    onChange={(e) => setFormData({ ...formData, lab_units: parseFloat(e.target.value) })}
                    required
                    min={0}
                    step={0.5}
                  />
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">
                    Total Units: <strong>{formatUnits(formData.lecture_units + formData.lab_units)}</strong>
                  </p>
                </div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm font-medium">Active</span>
                </label>
              </div>
              <div className="border-t px-6 py-4 flex justify-end gap-3">
                <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={processing}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleSave} disabled={processing}>
                  {processing ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
