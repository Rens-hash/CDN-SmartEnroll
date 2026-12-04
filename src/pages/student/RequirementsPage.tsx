import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { StudentLayout } from '../../components/student/StudentLayout'
import { Card } from '../../components/common/Card'
import { Button } from '../../components/common/Button'
import { Badge } from '../../components/common/Badge'
import { Loading } from '../../components/common/Loading'
import { Alert } from '../../components/common/Alert'
import { useProfile } from '../../hooks/useProfile'
import { useEnrollment } from '../../hooks/useEnrollment'
import { isEnrollmentFormComplete } from '../../services/enrollmentService'
import {
  getRequiredDocumentsForStudent,
  getStudentDocumentsForApplication,
  uploadDocumentFile,
  createStudentDocument,
  deleteStudentDocument,
  validateFile,
  getExistingDocument,
  checkRequirementsComplete,
} from '../../services/documentService'
import { RequirementDefinition, StudentDocument } from '../../types'
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  XCircle, 
  Clock,
  AlertTriangle,
  Trash2,
  Eye,
  RefreshCw
} from 'lucide-react'
import { formatFileSize, formatRelativeTime, formatRequirementStatus } from '../../utils/format'

export default function RequirementsPage() {
  const navigate = useNavigate()
  const { profile } = useProfile()
  const { currentApplication, refetch } = useEnrollment()
  
  const [requirements, setRequirements] = useState<RequirementDefinition[]>([])
  const [documents, setDocuments] = useState<StudentDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [completionStatus, setCompletionStatus] = useState({ total: 0, submitted: 0, verified: 0, complete: false })
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({})

  useEffect(() => {
    loadRequirements()
  }, [currentApplication])

  const loadRequirements = async () => {
    if (!currentApplication || !profile || !('id' in profile)) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      
      // Load required documents based on classification
      const reqDocs = await getRequiredDocumentsForStudent(
        currentApplication.student_classification,
        currentApplication.program_id,
        currentApplication.year_level_id
      )
      setRequirements(reqDocs)

      // Load submitted documents
      const studentDocs = await getStudentDocumentsForApplication(
        profile.id,
        currentApplication.id
      )
      setDocuments(studentDocs)

      // Check completion status
      const status = await checkRequirementsComplete(
        currentApplication.student_classification,
        currentApplication.id,
        currentApplication.program_id,
        currentApplication.year_level_id
      )
      setCompletionStatus(status)

    } catch (err: any) {
      console.error('Error loading requirements:', err)
      setError(err.message || 'Failed to load requirements')
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = async (requirement: RequirementDefinition, file: File) => {
    if (!profile || !('id' in profile) || !currentApplication) return

    setError('')
    setSuccess('')

    // Validate file
    const validation = validateFile(file, requirement)
    if (!validation.valid) {
      setError(validation.error || 'Invalid file')
      return
    }

    try {
      setUploading(requirement.id)

      // Check if document already exists
      const existing = await getExistingDocument(currentApplication.id, requirement.id)
      if (existing && existing.status !== 'rejected' && existing.status !== 'needs_resubmission') {
        setError('You have already uploaded this document. Delete the existing one first to replace it.')
        setUploading(null)
        return
      }

      // Upload file to storage
      const filePath = await uploadDocumentFile(file, profile.id, requirement.id)

      // Create document record
      await createStudentDocument(
        profile.id,
        currentApplication.id,
        requirement.id,
        file,
        filePath
      )

      setSuccess(`${requirement.name} uploaded successfully!`)
      await loadRequirements()
      await refetch()
    } catch (err: any) {
      console.error('Error uploading document:', err)
      setError(err.message || 'Failed to upload document')
    } finally {
      setUploading(null)
    }
  }

  const handleDelete = async (doc: StudentDocument) => {
    if (!confirm('Are you sure you want to delete this document?')) return

    try {
      await deleteStudentDocument(doc.id, doc.file_path)
      setSuccess('Document deleted successfully')
      await loadRequirements()
      await refetch()
    } catch (err: any) {
      console.error('Error deleting document:', err)
      setError(err.message || 'Failed to delete document')
    }
  }

  const getDocumentForRequirement = (requirementId: string): StudentDocument | undefined => {
    return documents.find(doc => doc.requirement_definition_id === requirementId)
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return <Badge variant="success"><CheckCircle className="w-3 h-3 mr-1" />Verified</Badge>
      case 'pending_verification':
      case 'submitted':
        return <Badge variant="info"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
      case 'rejected':
        return <Badge variant="danger"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>
      case 'needs_resubmission':
        return <Badge variant="warning"><AlertTriangle className="w-3 h-3 mr-1" />Needs Resubmission</Badge>
      default:
        return <Badge variant="gray">Not Submitted</Badge>
    }
  }

  if (!currentApplication) {
    return (
      <StudentLayout currentApplication={currentApplication}>
        <Alert
          variant="warning"
          title="No Active Enrollment"
          message="Please start your enrollment application first before uploading requirements."
        />
        <div className="mt-4">
          <Button variant="primary" onClick={() => navigate('/student/enroll')}>
            Start Enrollment
          </Button>
        </div>
      </StudentLayout>
    )
  }

  if (loading) {
    return (
      <StudentLayout currentApplication={currentApplication}>
        <Loading fullScreen message="Loading requirements..." />
      </StudentLayout>
    )
  }

  const progressPercentage = completionStatus.total > 0 
    ? Math.round((completionStatus.verified / completionStatus.total) * 100) 
    : 0
  const canEditEnrollmentForm =
    currentApplication.status === 'for_revision' ||
    !isEnrollmentFormComplete(currentApplication)

  return (
    <StudentLayout currentApplication={currentApplication}>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">My Requirements</h1>
          <p className="text-gray-600">
            Upload all required documents for your enrollment application
          </p>
        </div>

        {/* Progress Card */}
        <Card className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Upload Progress</h3>
              <p className="text-sm text-gray-600 mt-1">
                {completionStatus.verified} of {completionStatus.total} requirements completed
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-primary-600">{progressPercentage}%</div>
              <p className="text-xs text-gray-500">Complete</p>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-primary-600 h-3 rounded-full transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </Card>

        {/* Alerts */}
        {error && (
          <Alert variant="error" message={error} onClose={() => setError('')} className="mb-6" />
        )}
        {success && (
          <Alert variant="success" message={success} onClose={() => setSuccess('')} className="mb-6" />
        )}

        {completionStatus.complete && (
          <Alert
            variant="success"
            title="All Requirements Completed!"
            message="You have submitted and verified all required documents. You can now proceed to select your subjects."
            className="mb-6"
          />
        )}

        {/* Requirements List */}
        <div className="space-y-4">
          {requirements.map((requirement) => {
            const doc = getDocumentForRequirement(requirement.id)
            const canUpload = !doc || doc.status === 'rejected' || doc.status === 'needs_resubmission'
            const isUploading = uploading === requirement.id

            return (
              <Card key={requirement.id}>
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-start gap-3 mb-3">
                      <FileText className="w-6 h-6 text-primary-600 mt-1 flex-shrink-0" />
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-1">{requirement.name}</h3>
                        <p className="text-sm text-gray-600 mb-2">{requirement.description}</p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                          <span>Accepted: {requirement.accepted_formats.join(', ').toUpperCase()}</span>
                          <span>•</span>
                          <span>Max size: {requirement.max_file_size_mb}MB</span>
                        </div>
                      </div>
                    </div>

                    {doc && (
                      <div className="ml-9 bg-gray-50 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            {getStatusBadge(doc.status)}
                            <span className="text-sm text-gray-600">{doc.file_name}</span>
                          </div>
                          <span className="text-xs text-gray-500">{formatFileSize(doc.file_size)}</span>
                        </div>
                        <p className="text-xs text-gray-500 mb-2">
                          Uploaded {formatRelativeTime(doc.created_at)}
                        </p>
                        {doc.rejection_reason && (
                          <div className="bg-red-50 border border-red-200 rounded p-2 mt-2">
                            <p className="text-xs text-red-800">
                              <strong>Rejection Reason:</strong> {doc.rejection_reason}
                            </p>
                          </div>
                        )}
                        {doc.remarks && (
                          <div className="bg-blue-50 border border-blue-200 rounded p-2 mt-2">
                            <p className="text-xs text-blue-800">
                              <strong>Remarks:</strong> {doc.remarks}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 md:ml-4">
                    {canUpload && (
                      <div>
                        <input
                          ref={(element) => {
                            fileInputRefs.current[requirement.id] = element
                          }}
                          type="file"
                          className="hidden"
                          accept={requirement.accepted_formats.map(f => `.${f}`).join(',')}
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) handleFileSelect(requirement, file)
                            e.target.value = ''
                          }}
                          disabled={isUploading}
                        />
                        <Button
                          type="button"
                          variant={doc ? 'secondary' : 'primary'}
                          size="sm"
                          icon={isUploading ? RefreshCw : Upload}
                          disabled={isUploading}
                          className={isUploading ? 'animate-spin' : ''}
                          onClick={() => fileInputRefs.current[requirement.id]?.click()}
                        >
                          {isUploading ? 'Uploading...' : doc ? 'Replace' : 'Upload'}
                        </Button>
                      </div>
                    )}
                    {doc && doc.status !== 'verified' && (
                      <Button
                        variant="danger"
                        size="sm"
                        icon={Trash2}
                        onClick={() => handleDelete(doc)}
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>

        {requirements.length === 0 && (
          <Card>
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No requirements found for your student classification.</p>
            </div>
          </Card>
        )}

        {/* Navigation Buttons */}
        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button
            variant="secondary"
            onClick={() => navigate(
              canEditEnrollmentForm ? '/student/enroll' : '/student/dashboard'
            )}
            className="w-full sm:w-auto"
          >
            {canEditEnrollmentForm ? 'Back to Enrollment Form' : 'Back to Dashboard'}
          </Button>
          <Button
            variant="primary"
            onClick={() => navigate('/student/subjects')}
            disabled={!completionStatus.complete}
            className="w-full sm:w-auto"
          >
            Continue to Subject Selection
          </Button>
        </div>
      </div>
    </StudentLayout>
  )
}
