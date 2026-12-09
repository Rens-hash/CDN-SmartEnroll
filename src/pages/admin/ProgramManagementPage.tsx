import { useState, useEffect } from 'react'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { Card } from '../../components/common/Card'
import { ClickableTableRow } from '../../components/common/ClickableTableRow'
import { Button } from '../../components/common/Button'
import { Input } from '../../components/common/Input'
import { Select } from '../../components/common/Select'
import { Badge } from '../../components/common/Badge'
import { Loading } from '../../components/common/Loading'
import { Alert } from '../../components/common/Alert'
import {
  getAllProgramsWithDepartments,
  getAllDepartments,
  createProgram,
  updateProgram,
  deleteProgram,
  toggleProgramStatus,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from '../../services/academicService'
import { Plus, Edit, Trash2, CheckCircle, XCircle, X, Briefcase } from 'lucide-react'

export default function ProgramManagementPage() {
  const [programs, setPrograms] = useState<any[]>([])
  const [departments, setDepartments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [programModalOpen, setProgramModalOpen] = useState(false)
  const [deptModalOpen, setDeptModalOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [selectedItem, setSelectedItem] = useState<any>(null)
  const [processing, setProcessing] = useState(false)
  const [activeTab, setActiveTab] = useState<'programs' | 'departments'>('programs')

  const [programForm, setProgramForm] = useState({
    code: '',
    name: '',
    description: '',
    department_id: '',
    duration_years: 4,
    is_active: true,
  })

  const [deptForm, setDeptForm] = useState({
    code: '',
    name: '',
    description: '',
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [programsData, deptsData] = await Promise.all([
        getAllProgramsWithDepartments(),
        getAllDepartments(),
      ])
      setPrograms(programsData)
      setDepartments(deptsData)
    } catch (err: any) {
      setError(err.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateProgram = () => {
    setEditMode(false)
    setSelectedItem(null)
    setProgramForm({
      code: '',
      name: '',
      description: '',
      department_id: departments[0]?.id || '',
      duration_years: 4,
      is_active: true,
    })
    setProgramModalOpen(true)
  }

  const handleEditProgram = (program: any) => {
    setEditMode(true)
    setSelectedItem(program)
    setProgramForm({
      code: program.code,
      name: program.name,
      description: program.description || '',
      department_id: program.department_id,
      duration_years: program.duration_years,
      is_active: program.is_active,
    })
    setProgramModalOpen(true)
  }

  const handleSaveProgram = async () => {
    if (!programForm.code || !programForm.name || !programForm.department_id) {
      setError('Code, name, and department are required')
      return
    }

    try {
      setProcessing(true)
      setError('')

      if (editMode && selectedItem) {
        await updateProgram(selectedItem.id, programForm)
        setSuccess('Program updated successfully')
      } else {
        await createProgram(programForm)
        setSuccess('Program created successfully')
      }

      setProgramModalOpen(false)
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to save program')
    } finally {
      setProcessing(false)
    }
  }

  const handleDeleteProgram = async (program: any) => {
    if (!confirm(`Delete program "${program.name}"? This cannot be undone.`)) return

    try {
      setProcessing(true)
      await deleteProgram(program.id)
      setSuccess('Program deleted successfully')
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to delete program')
    } finally {
      setProcessing(false)
    }
  }

  const handleToggleProgramStatus = async (program: any) => {
    try {
      await toggleProgramStatus(program.id, !program.is_active)
      setSuccess(`Program ${program.is_active ? 'deactivated' : 'activated'}`)
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to update status')
    }
  }

  const handleCreateDepartment = () => {
    setEditMode(false)
    setSelectedItem(null)
    setDeptForm({ code: '', name: '', description: '' })
    setDeptModalOpen(true)
  }

  const handleEditDepartment = (dept: any) => {
    setEditMode(true)
    setSelectedItem(dept)
    setDeptForm({
      code: dept.code,
      name: dept.name,
      description: dept.description || '',
    })
    setDeptModalOpen(true)
  }

  const handleSaveDepartment = async () => {
    if (!deptForm.code || !deptForm.name) {
      setError('Code and name are required')
      return
    }

    try {
      setProcessing(true)
      setError('')

      if (editMode && selectedItem) {
        await updateDepartment(selectedItem.id, deptForm)
        setSuccess('Department updated successfully')
      } else {
        await createDepartment(deptForm)
        setSuccess('Department created successfully')
      }

      setDeptModalOpen(false)
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to save department')
    } finally {
      setProcessing(false)
    }
  }

  const handleDeleteDepartment = async (dept: any) => {
    if (!confirm(`Delete department "${dept.name}"? This will affect all associated programs.`)) return

    try {
      setProcessing(true)
      await deleteDepartment(dept.id)
      setSuccess('Department deleted successfully')
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to delete department')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <AdminLayout>
      <div>
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              Program Management
            </h1>
            <p className="text-gray-600">
              Manage academic programs and departments
            </p>
          </div>
        </div>

        {error && <Alert variant="error" message={error} onClose={() => setError('')} className="mb-6" />}
        {success && <Alert variant="success" message={success} onClose={() => setSuccess('')} className="mb-6" />}

        {/* Tabs */}
        <div className="mb-6 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab('programs')}
            className={`px-4 py-2 font-medium rounded-lg ${
              activeTab === 'programs'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Programs ({programs.length})
          </button>
          <button
            onClick={() => setActiveTab('departments')}
            className={`px-4 py-2 font-medium rounded-lg ${
              activeTab === 'departments'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Departments ({departments.length})
          </button>
        </div>

        {/* Programs Tab */}
        {activeTab === 'programs' && (
          <Card
            action={
              <Button variant="primary" icon={Plus} onClick={handleCreateProgram}>
                Add Program
              </Button>
            }
          >
            {loading ? (
              <Loading message="Loading programs..." />
            ) : programs.length === 0 ? (
              <div className="text-center py-12">
                <Briefcase className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">No programs configured</p>
                <Button variant="primary" icon={Plus} onClick={handleCreateProgram}>
                  Add First Program
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Code</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Program Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Duration</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {programs.map((prog) => (
                      <ClickableTableRow
                        key={prog.id}
                        onOpen={() => handleEditProgram(prog)}
                        ariaLabel={`View program details for ${prog.name}`}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-6 py-4">
                          <span className="text-sm font-mono font-medium text-gray-900">{prog.code}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{prog.name}</p>
                            {prog.description && (
                              <p className="text-sm text-gray-500">{prog.description}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {prog.department?.name}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {prog.duration_years} years
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={prog.is_active ? 'success' : 'danger'}>
                            {prog.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleEditProgram(prog)}
                              className="text-blue-600 hover:text-blue-900"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleToggleProgramStatus(prog)}
                              className={prog.is_active ? "text-orange-600 hover:text-orange-900" : "text-green-600 hover:text-green-900"}
                              title={prog.is_active ? 'Deactivate' : 'Activate'}
                            >
                              {prog.is_active ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                            </button>
                            <button
                              onClick={() => handleDeleteProgram(prog)}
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
        )}

        {/* Departments Tab */}
        {activeTab === 'departments' && (
          <Card
            action={
              <Button variant="primary" icon={Plus} onClick={handleCreateDepartment}>
                Add Department
              </Button>
            }
          >
            {loading ? (
              <Loading message="Loading departments..." />
            ) : departments.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-600 mb-4">No departments configured</p>
                <Button variant="primary" icon={Plus} onClick={handleCreateDepartment}>
                  Add First Department
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Code</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department Name</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {departments.map((dept) => (
                      <ClickableTableRow
                        key={dept.id}
                        onOpen={() => handleEditDepartment(dept)}
                        ariaLabel={`View department details for ${dept.name}`}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-6 py-4">
                          <span className="text-sm font-mono font-medium text-gray-900">{dept.code}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{dept.name}</p>
                            {dept.description && (
                              <p className="text-sm text-gray-500">{dept.description}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleEditDepartment(dept)}
                              className="text-blue-600 hover:text-blue-900"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteDepartment(dept)}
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
        )}

        {/* Program Modal */}
        {programModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  {editMode ? 'Edit Program' : 'Add Program'}
                </h3>
                <button onClick={() => setProgramModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-4 p-4 sm:p-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Program Code"
                    value={programForm.code}
                    onChange={(e) => setProgramForm({ ...programForm, code: e.target.value })}
                    required
                    placeholder="e.g., BSIT"
                  />
                  <Select
                    label="Department"
                    value={programForm.department_id}
                    onChange={(e) => setProgramForm({ ...programForm, department_id: e.target.value })}
                    options={departments.map((d) => ({ value: d.id, label: d.name }))}
                    required
                  />
                </div>
                <Input
                  label="Program Name"
                  value={programForm.name}
                  onChange={(e) => setProgramForm({ ...programForm, name: e.target.value })}
                  required
                  placeholder="e.g., Bachelor of Science in Information Technology"
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={programForm.description}
                    onChange={(e) => setProgramForm({ ...programForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    rows={2}
                    placeholder="Optional description"
                  />
                </div>
                <Input
                  type="number"
                  label="Duration (Years)"
                  value={programForm.duration_years}
                  onChange={(e) => setProgramForm({ ...programForm, duration_years: parseInt(e.target.value) })}
                  required
                  min={1}
                  max={10}
                />
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={programForm.is_active}
                    onChange={(e) => setProgramForm({ ...programForm, is_active: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm font-medium">Active</span>
                </label>
              </div>
              <div className="border-t px-6 py-4 flex justify-end gap-3">
                <Button variant="secondary" onClick={() => setProgramModalOpen(false)} disabled={processing}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleSaveProgram} disabled={processing}>
                  {processing ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Department Modal */}
        {deptModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  {editMode ? 'Edit Department' : 'Add Department'}
                </h3>
                <button onClick={() => setDeptModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <Input
                  label="Department Code"
                  value={deptForm.code}
                  onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                  required
                  placeholder="e.g., CCS"
                />
                <Input
                  label="Department Name"
                  value={deptForm.name}
                  onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                  required
                  placeholder="e.g., College of Computer Studies"
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={deptForm.description}
                    onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    rows={2}
                    placeholder="Optional description"
                  />
                </div>
              </div>
              <div className="border-t px-6 py-4 flex justify-end gap-3">
                <Button variant="secondary" onClick={() => setDeptModalOpen(false)} disabled={processing}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleSaveDepartment} disabled={processing}>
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
