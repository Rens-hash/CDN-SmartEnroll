import { useState, useEffect } from 'react'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { Card } from '../../components/common/Card'
import { ClickableTableRow } from '../../components/common/ClickableTableRow'
import { Button } from '../../components/common/Button'
import { Input } from '../../components/common/Input'
import { Badge } from '../../components/common/Badge'
import { Loading } from '../../components/common/Loading'
import { Alert } from '../../components/common/Alert'
import {
  getAllRequirements,
  createRequirement,
  updateRequirement,
  deleteRequirement,
  toggleRequirementStatus,
} from '../../services/requirementsService'
import { Plus, Edit, Trash2, CheckCircle, XCircle, X } from 'lucide-react'

export default function RequirementsManagementPage() {
  const [requirements, setRequirements] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [selectedRequirement, setSelectedRequirement] = useState<any>(null)
  const [processing, setProcessing] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    required_for_new: false,
    required_for_transferee: false,
    required_for_returning: false,
    required_for_old: false,
    is_active: true,
  })

  useEffect(() => {
    loadRequirements()
  }, [])

  const loadRequirements = async () => {
    try {
      setLoading(true)
      const data = await getAllRequirements()
      setRequirements(data)
    } catch (err: any) {
      setError(err.message || 'Failed to load requirements')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditMode(false)
    setSelectedRequirement(null)
    setFormData({
      name: '',
      description: '',
      required_for_new: false,
      required_for_transferee: false,
      required_for_returning: false,
      required_for_old: false,
      is_active: true,
    })
    setModalOpen(true)
  }

  const handleEdit = (requirement: any) => {
    setEditMode(true)
    setSelectedRequirement(requirement)
    setFormData({
      name: requirement.name,
      description: requirement.description || '',
      required_for_new: requirement.required_for_new,
      required_for_transferee: requirement.required_for_transferee,
      required_for_returning: requirement.required_for_returning,
      required_for_old: requirement.required_for_old,
      is_active: requirement.is_active,
    })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name.trim()) {
      setError('Requirement name is required')
      return
    }

    try {
      setProcessing(true)
      setError('')

      if (editMode && selectedRequirement) {
        await updateRequirement(selectedRequirement.id, formData)
        setSuccess('Requirement updated successfully')
      } else {
        await createRequirement(formData)
        setSuccess('Requirement created successfully')
      }

      setModalOpen(false)
      await loadRequirements()
    } catch (err: any) {
      setError(err.message || 'Failed to save requirement')
    } finally {
      setProcessing(false)
    }
  }

  const handleDelete = async (requirement: any) => {
    if (!confirm(`Delete requirement "${requirement.name}"? This cannot be undone.`)) return

    try {
      setProcessing(true)
      await deleteRequirement(requirement.id)
      setSuccess('Requirement deleted successfully')
      await loadRequirements()
    } catch (err: any) {
      setError(err.message || 'Failed to delete requirement')
    } finally {
      setProcessing(false)
    }
  }

  const handleToggleStatus = async (requirement: any) => {
    try {
      await toggleRequirementStatus(requirement.id, !requirement.is_active)
      setSuccess(`Requirement ${requirement.is_active ? 'deactivated' : 'activated'}`)
      await loadRequirements()
    } catch (err: any) {
      setError(err.message || 'Failed to update status')
    }
  }

  return (
    <AdminLayout>
      <div>
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              Requirements Management
            </h1>
            <p className="text-gray-600">
              Configure document requirements for enrollment
            </p>
          </div>
          <Button variant="primary" icon={Plus} onClick={handleCreate} className="w-full sm:w-auto">
            Add Requirement
          </Button>
        </div>

        {error && <Alert variant="error" message={error} onClose={() => setError('')} className="mb-6" />}
        {success && <Alert variant="success" message={success} onClose={() => setSuccess('')} className="mb-6" />}

        <Card>
          {loading ? (
            <Loading message="Loading requirements..." />
          ) : requirements.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600 mb-4">No requirements configured</p>
              <Button variant="primary" icon={Plus} onClick={handleCreate}>
                Add First Requirement
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">New</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Transferee</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Returnee</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Continuing</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {requirements.map((req) => (
                    <ClickableTableRow
                      key={req.id}
                      onOpen={() => handleEdit(req)}
                      ariaLabel={`View requirement details for ${req.name}`}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{req.name}</p>
                          {req.description && (
                            <p className="text-sm text-gray-500">{req.description}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {req.required_for_new ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <XCircle className="w-5 h-5 text-gray-300" />
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {req.required_for_transferee ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <XCircle className="w-5 h-5 text-gray-300" />
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {req.required_for_returning ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <XCircle className="w-5 h-5 text-gray-300" />
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {req.required_for_old ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <XCircle className="w-5 h-5 text-gray-300" />
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={req.is_active ? 'success' : 'danger'}>
                          {req.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEdit(req)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(req)}
                            className={req.is_active ? "text-orange-600 hover:text-orange-900" : "text-green-600 hover:text-green-900"}
                            title={req.is_active ? 'Deactivate' : 'Activate'}
                          >
                            {req.is_active ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => handleDelete(req)}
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
            <div className="bg-white rounded-lg max-w-2xl w-full">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  {editMode ? 'Edit Requirement' : 'Add Requirement'}
                </h3>
                <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <Input
                  label="Requirement Name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder="e.g., Birth Certificate"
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
                    placeholder="Optional description"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Required For
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.required_for_new}
                        onChange={(e) => setFormData({ ...formData, required_for_new: e.target.checked })}
                        className="rounded"
                      />
                      <span className="text-sm">New Students</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.required_for_transferee}
                        onChange={(e) => setFormData({ ...formData, required_for_transferee: e.target.checked })}
                        className="rounded"
                      />
                      <span className="text-sm">Transferees</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.required_for_returning}
                        onChange={(e) => setFormData({ ...formData, required_for_returning: e.target.checked })}
                        className="rounded"
                      />
                      <span className="text-sm">Returnees</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.required_for_old}
                        onChange={(e) => setFormData({ ...formData, required_for_old: e.target.checked })}
                        className="rounded"
                      />
                      <span className="text-sm">Continuing Students</span>
                    </label>
                  </div>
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
