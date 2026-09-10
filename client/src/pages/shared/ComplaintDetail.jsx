import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchComplaintById, updateComplaintStatus, assignOfficer,
  voteComplaint, submitFeedback
} from '../../redux/slices/complaintSlice';
import { CitizenLayout, RoleLayout } from '../../layouts/AppLayout';
import { StatusBadge, PriorityBadge } from '../../components/shared/Badges';
import StatusTracker from '../../components/shared/StatusTracker';
import ComplaintTimeline from '../../components/shared/ComplaintTimeline';
import MapView from '../../components/shared/MapView';
import api from '../../services/api';
import {
  Star, ShieldAlert, ArrowLeft, UserCheck, ThumbsUp,
  Upload, X, Calendar, Package, Clock, ClipboardList, Hammer, 
  CheckCircle2, AlertOctagon, MapPin, XCircle, Camera, User
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { NOTE_TYPE_CONFIG } from '../../utils/constants';

// ─── BUG FIX: Layout is NOT defined inside the component render ───────────────
// It's computed once outside using a stable wrapper approach.
// This prevents React from seeing a new component type on every render,
// which was causing child components (textareas, inputs) to remount and lose focus.
const LayoutWrapper = ({ role, title, children }) => {
  if (role === 'citizen') {
    return <CitizenLayout title={title}>{children}</CitizenLayout>;
  }
  return <RoleLayout title={title} role={role}>{children}</RoleLayout>;
};

// ─── Image Preview Modal ───────────────────────────────────────────────────────
const ImagePreviewModal = ({ src, onClose }) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
    <div className="relative max-w-3xl w-full" onClick={e => e.stopPropagation()}>
      <button onClick={onClose} className="absolute -top-10 right-0 text-white hover:text-slate-300 p-2">
        <X size={24} />
      </button>
      <img src={src} alt="Full size" className="w-full max-h-[80vh] object-contain rounded-xl" />
    </div>
  </div>
);

// ─── Support Button ────────────────────────────────────────────────────────────
const SupportButton = ({ complaint, userId, onVote }) => {
  const hasVoted = complaint.votes?.some(v =>
    (typeof v === 'string' ? v : v?._id?.toString?.() || v?.toString?.()) === userId?.toString()
  );
  return (
    <button
      onClick={onVote}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-200 border-2 ${
        hasVoted
          ? 'bg-primary-500 text-white border-primary-500 hover:bg-primary-600'
          : 'bg-white dark:bg-gray-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-gray-700 hover:border-primary-400 hover:text-primary-600'
      }`}
    >
      <ThumbsUp size={16} className={hasVoted ? 'fill-white' : ''} />
      <span>{hasVoted ? 'Supported' : 'Support'}</span>
      <span className={`px-1.5 py-0.5 rounded-full text-xs font-bold ${hasVoted ? 'bg-white/20' : 'bg-slate-100 dark:bg-gray-800 text-slate-700 dark:text-slate-300'}`}>
        {complaint.supportCount || 0}
      </span>
    </button>
  );
};

export default function ComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user } = useSelector((s) => s.auth);
  const { current: complaint, loading } = useSelector((s) => s.complaints);

  const [officers, setOfficers] = useState([]);
  const [selectedOfficer, setSelectedOfficer] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [statusLoading, setStatusLoading] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [modalType, setModalType] = useState('inspection');

  // ─── BUG FIX: All modal form state is stable ──────────────────────────────
  // These state variables are only for the modal, so they don't cause
  // the outer page to re-render and lose focus on other inputs.
  const [modalRemarks, setModalRemarks] = useState('');
  const [modalNoteType, setModalNoteType] = useState('status_change');
  const [modalMaterials, setModalMaterials] = useState('');
  const [modalEstCompletion, setModalEstCompletion] = useState('');
  const [progressImages, setProgressImages] = useState([]); // Array of File objects
  const [imagePreviews, setImagePreviews] = useState([]); // Array of object URLs
  const [previewSrc, setPreviewSrc] = useState(null);

  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  useEffect(() => {
    dispatch(fetchComplaintById(id));
  }, [dispatch, id]);

  // Load department officers if user is admin
  useEffect(() => {
    if (complaint && ['dept_admin', 'super_admin'].includes(user?.role)) {
      api.get(`/users/officers?department=${complaint.department?._id || ''}`)
        .then(({ data }) => setOfficers(data.officers || []))
        .catch(err => console.error('Failed to load officers', err));
    }
  }, [complaint, user]);

  // Clean up object URLs when modal closes or images change
  useEffect(() => {
    return () => {
      imagePreviews.forEach(url => URL.revokeObjectURL(url));
    };
  }, [imagePreviews]);

  const handleImageChange = useCallback((e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    // Revoke old previews
    imagePreviews.forEach(url => URL.revokeObjectURL(url));
    const previews = files.map(f => URL.createObjectURL(f));
    setProgressImages(files);
    setImagePreviews(previews);
  }, [imagePreviews]);

  const removeProgressImage = useCallback((idx) => {
    URL.revokeObjectURL(imagePreviews[idx]);
    setProgressImages(prev => prev.filter((_, i) => i !== idx));
    setImagePreviews(prev => prev.filter((_, i) => i !== idx));
  }, [imagePreviews]);

  const openStatusModal = useCallback((type) => {
    setModalType(type);
    setModalRemarks('');
    setModalNoteType('status_change');
    setModalMaterials('');
    setModalEstCompletion('');
    setProgressImages([]);
    setImagePreviews([]);
    setShowProgressModal(true);
  }, []);

  const closeModal = useCallback(() => {
    setShowProgressModal(false);
    imagePreviews.forEach(url => URL.revokeObjectURL(url));
    setProgressImages([]);
    setImagePreviews([]);
  }, [imagePreviews]);

  const handleAssign = async () => {
    if (!selectedOfficer) {
      toast.error('Please select an officer first');
      return;
    }
    setAssigning(true);
    try {
      const result = await dispatch(assignOfficer({ id: complaint._id, officerId: selectedOfficer }));
      if (assignOfficer.fulfilled.match(result)) {
        toast.success('Officer assigned successfully!');
        dispatch(fetchComplaintById(id));
      } else {
        toast.error(result.payload || 'Failed to assign officer');
      }
    } catch (err) {
      toast.error('Failed to assign officer');
    } finally {
      setAssigning(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setStatusLoading(true);
    try {
      const result = await dispatch(updateComplaintStatus({
        id: complaint._id,
        status: modalType,
        remarks: modalRemarks,
        noteType: modalNoteType,
        materialsRequired: modalMaterials || undefined,
        estimatedCompletion: modalEstCompletion || undefined,
        images: progressImages, // Array of File objects
      }));
      if (updateComplaintStatus.fulfilled.match(result)) {
        toast.success(`Status updated to "${modalType.replace('_', ' ')}"`);
        closeModal();
        dispatch(fetchComplaintById(id));
      } else {
        toast.error(result.payload || 'Failed to update status');
      }
    } catch (err) {
      toast.error('Failed to update status');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleVote = async () => {
    try {
      const result = await dispatch(voteComplaint(complaint._id));
      if (voteComplaint.fulfilled.match(result)) {
        const { hasVoted } = result.payload;
        toast.success(hasVoted ? 'Support added!' : 'Support removed');
        dispatch(fetchComplaintById(id));
      } else {
        toast.error(result.payload || 'Failed to vote');
      }
    } catch (err) {
      toast.error('Failed to vote');
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setSubmittingFeedback(true);
    try {
      const result = await dispatch(submitFeedback({ id: complaint._id, rating, feedback }));
      if (submitFeedback.fulfilled.match(result)) {
        toast.success('Thank you for your rating and verification!');
        dispatch(fetchComplaintById(id));
      }
    } catch (err) {
      toast.error('Failed to submit feedback');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  if (loading) {
    return (
      <LayoutWrapper role={user?.role} title="Loading...">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600" />
        </div>
      </LayoutWrapper>
    );
  }

  if (!complaint) {
    return (
      <LayoutWrapper role={user?.role} title="Not Found">
        <div className="text-center py-12">
          <ShieldAlert className="mx-auto text-red-500 mb-3" size={48} />
          <h3 className="font-bold text-slate-800 dark:text-white text-lg">Complaint Not Found</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            The record doesn't exist or you don't have permission to view it.
          </p>
          <button onClick={() => navigate(-1)} className="btn btn-primary btn-sm mt-4">Go Back</button>
        </div>
      </LayoutWrapper>
    );
  }

  const layoutTitle = `Complaint ${complaint.complaintId}`;
  const hasVoted = complaint.votes?.some(v =>
    (typeof v === 'string' ? v : v?._id?.toString?.() || v?.toString?.()) === user?._id?.toString()
  );

  return (
    <LayoutWrapper role={user?.role} title={layoutTitle}>
      <div className="space-y-6">
        {/* Detail Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 p-5 rounded-2xl">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-400">{complaint.complaintId}</span>
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
              {complaint.isEscalated && (
                <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-bold flex items-center gap-1">
                  <ShieldAlert size={12} /> ESCALATED (L{complaint.escalationLevel})
                </span>
              )}
            </div>
            <h2 className="text-xl font-display font-bold text-slate-800 dark:text-white">{complaint.title}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reported by <strong>{complaint.citizen?.name}</strong> on {new Date(complaint.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {/* Support button — visible to ALL authenticated users */}
            <SupportButton complaint={complaint} userId={user?._id} onVote={handleVote} />
            <button onClick={() => navigate(-1)} className="btn btn-secondary btn-sm">
              <ArrowLeft size={16} /> Back
            </button>
          </div>
        </div>

        {/* Status Pipeline Tracker */}
        <div className="card p-6">
          <h3 className="font-display font-bold text-sm text-slate-500 uppercase tracking-wider mb-6">Resolution Pipeline</h3>
          <StatusTracker currentStatus={complaint.status} />
        </div>

        {/* Main Content Split Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description card */}
            <div className="card p-6 space-y-4">
              {complaint.aiSummary && (
                <div className="mb-6 p-4 bg-primary-50 dark:bg-primary-900/10 border border-primary-200 dark:border-primary-900/30 rounded-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 bg-primary-500 text-white text-[10px] px-2 py-0.5 rounded-bl-lg font-bold">AI SUMMARY</div>
                  <h3 className="font-semibold text-primary-800 dark:text-primary-300 mb-1 flex items-center gap-1.5">
                    ✨ Auto-Generated Summary
                  </h3>
                  <p className="text-sm text-primary-900/80 dark:text-primary-100/80 leading-relaxed">
                    {complaint.aiSummary}
                  </p>
                </div>
              )}

              <div>
                <h3 className="font-semibold text-slate-800 dark:text-white mb-2">Original Description</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-gray-800/30 p-4 rounded-xl whitespace-pre-wrap">
                  {complaint.description}
                </p>
              </div>

              {/* Photos Proof */}
              {complaint.images && complaint.images.length > 0 && (
                <div>
                  <h3 className="font-semibold text-slate-800 dark:text-white mb-2">Photo Evidence</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {complaint.images.map((img, i) => (
                      <div
                        key={i}
                        className="aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-gray-800 cursor-pointer"
                        onClick={() => setPreviewSrc(`http://localhost:5000${img}`)}
                      >
                        <img src={`http://localhost:5000${img}`} alt="evidence" className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Completion Proof Photos */}
              {complaint.completionImages && complaint.completionImages.length > 0 && (
                <div>
                  <h3 className="font-semibold text-slate-800 dark:text-white mb-2 flex items-center gap-1.5">
                    <CheckCircle2 size={16} className="text-emerald-600" /> Resolution Proof (by Officer)
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {complaint.completionImages.map((img, i) => (
                      <div
                        key={i}
                        className="aspect-square rounded-xl overflow-hidden border-2 border-emerald-200 dark:border-emerald-950 cursor-pointer"
                        onClick={() => setPreviewSrc(`http://localhost:5000${img}`)}
                      >
                        <img src={`http://localhost:5000${img}`} alt="completion" className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Geo Location Map */}
            <div className="card p-6 space-y-3">
              <h3 className="font-semibold text-slate-800 dark:text-white">Pinpoint Location</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5"><MapPin size={12} className="shrink-0" /> {complaint.location?.address}</p>
              {complaint.location?.lat && (
                <MapView
                  center={[complaint.location.lat, complaint.location.lng]}
                  zoom={15}
                  height="260px"
                  complaints={[complaint]}
                />
              )}
            </div>
          </div>

          {/* Right Column - Actions & Timeline */}
          <div className="space-y-6">
            {/* Support Counter Card */}
            <div className="card p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-medium">Public Support</p>
                <p className="text-3xl font-display font-bold text-slate-800 dark:text-white">
                  {complaint.supportCount || 0}
                </p>
                <p className="text-xs text-slate-400">people support this</p>
              </div>
              <div className="p-4 rounded-2xl bg-primary-500/10 text-primary-500">
                <ThumbsUp size={22} />
              </div>
            </div>

            {/* Citizen Actions */}
            {user?.role === 'citizen' && (
              <div className="card p-6 space-y-4">
                <h3 className="font-display font-bold text-sm text-slate-800 dark:text-white">Citizen Panel</h3>
                {complaint.status === 'resolved' ? (
                  <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                    <div className="p-4 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-900/30 rounded-2xl text-xs space-y-2">
                      <p className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1"><CheckCircle2 size={16} /> Ticket Resolved!</p>
                      <p className="text-emerald-700 dark:text-emerald-400">Please rate the service to close the ticket.</p>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-500">Service Rating</label>
                      <div className="flex gap-2 mt-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            className="p-1 hover:scale-110 transition-transform"
                          >
                            <Star
                              size={24}
                              className={star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-500">Feedback / Remarks</label>
                      <textarea
                        rows={2}
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        placeholder="Add feedback about the repair quality or speed..."
                        className="form-input text-xs mt-1"
                        required
                      />
                    </div>

                    <button type="submit" disabled={submittingFeedback} className="btn-success btn-md w-full">
                      {submittingFeedback ? 'Submitting...' : 'Verify & Rate Resolution'}
                    </button>
                  </form>
                ) : complaint.status === 'verified' ? (
                  <div className="p-4 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/20 rounded-2xl text-center">
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">✓ Feedback Submitted</p>
                    <p className="text-xs text-slate-500 mt-1">Rating: {complaint.rating}/5. Thanks for verifying!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-500">
                      Support this complaint to boost department visibility and priority.
                    </p>
                    <SupportButton complaint={complaint} userId={user?._id} onVote={handleVote} />
                  </div>
                )}
              </div>
            )}

            {/* Officer Actions */}
            {user?.role === 'officer' && (
              <div className="card p-6 space-y-4">
                <h3 className="font-display font-bold text-sm text-slate-800 dark:text-white">Officer Operations</h3>
                {['assigned_officer', 'inspection', 'wip'].includes(complaint.status) ? (
                  <div className="space-y-2">
                    {complaint.status === 'assigned_officer' && (
                      <button onClick={() => openStatusModal('inspection')} className="btn-primary btn-md w-full flex items-center justify-center gap-2">
                        <Calendar size={16} /> Start Inspection
                      </button>
                    )}
                    {complaint.status === 'inspection' && (
                      <button onClick={() => openStatusModal('wip')} className="btn-primary btn-md w-full flex items-center justify-center gap-2">
                        <Hammer size={16} /> Start Repair Work
                      </button>
                    )}
                    {['inspection', 'wip'].includes(complaint.status) && (
                      <>
                        <button onClick={() => openStatusModal('resolved')} className="btn-success btn-md w-full flex items-center justify-center gap-2">
                          <CheckCircle2 size={16} /> Mark Issue Resolved
                        </button>
                        <button
                          onClick={() => { setModalNoteType('inspection_update'); openStatusModal(complaint.status); }}
                          className="btn btn-outline btn-sm w-full text-xs flex items-center justify-center gap-2"
                        >
                          <ClipboardList size={14} /> Add Progress Note
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 dark:bg-gray-800 rounded-xl text-center text-xs text-slate-500">
                    No pending actions for this complaint state.
                  </div>
                )}
              </div>
            )}

            {/* Dept Admin / Super Admin Actions */}
            {['dept_admin', 'super_admin'].includes(user?.role) && (
              <div className="card p-6 space-y-4">
                <h3 className="font-display font-bold text-sm text-slate-800 dark:text-white">Admin Operations</h3>
                {['assigned_dept', 'pending'].includes(complaint.status) ? (
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-500">Assign Field Officer</label>
                      <select
                        id="detail-assign-officer"
                        value={selectedOfficer}
                        onChange={(e) => setSelectedOfficer(e.target.value)}
                        className="form-select text-xs mt-1"
                      >
                        <option value="">Select Officer...</option>
                        {officers.map((o) => (
                          <option key={o._id} value={o._id}>
                            {o.name} ({o.employeeId || 'No ID'})
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      onClick={handleAssign}
                      disabled={assigning}
                      className="btn-primary btn-md w-full flex items-center justify-center gap-1.5"
                    >
                      <UserCheck size={16} /> {assigning ? 'Assigning...' : 'Assign Officer'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500">
                      Assigned to Officer: <strong>{complaint.assignedOfficer?.name || 'Not assigned'}</strong>
                    </p>
                    {complaint.status !== 'resolved' && complaint.status !== 'verified' && (
                      <button onClick={() => openStatusModal('rejected')} className="btn-danger btn-sm w-full flex items-center justify-center gap-2">
                        <XCircle size={14} /> Reject Complaint
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* History Timeline */}
            <div className="card p-6 space-y-4">
              <h3 className="font-display font-bold text-sm text-slate-800 dark:text-white">Complaint Timeline</h3>
              <ComplaintTimeline timeline={complaint.timeline} />
            </div>
          </div>
        </div>

        {/* ─── OFFICER STATUS UPDATE MODAL ────────────────────────────────────── */}
        <AnimatePresence>
          {showProgressModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
              onClick={closeModal}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 10 }}
                className="card w-full max-w-lg p-6 space-y-4 bg-white dark:bg-gray-900"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white capitalize">
                    {modalType.replace(/_/g, ' ')} Update
                  </h3>
                  <button onClick={closeModal} className="p-2 hover:bg-slate-100 dark:hover:bg-gray-800 rounded-xl">
                    <X size={18} className="text-slate-500" />
                  </button>
                </div>

                <form onSubmit={handleStatusUpdate} className="space-y-4">
                  {/* Note Type Selector */}
                  <div>
                    <label className="text-xs font-semibold text-slate-500">Update Type</label>
                    <select
                      value={modalNoteType}
                      onChange={(e) => setModalNoteType(e.target.value)}
                      className="form-select text-xs mt-1"
                    >
                      {Object.entries(NOTE_TYPE_CONFIG).map(([key, cfg]) => (
                        <option key={key} value={key}>{cfg.icon} {cfg.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Remarks */}
                  <div>
                    <label className="text-xs font-semibold text-slate-500">
                      Remarks / Description <span className="text-red-500">*</span>
                    </label>
                    {/* ─── BUG FIX: Using stable state (modalRemarks) prevents remount ─── */}
                    <textarea
                      rows={3}
                      value={modalRemarks}
                      onChange={(e) => setModalRemarks(e.target.value)}
                      placeholder="Enter remarks or description of work..."
                      className="form-input text-xs mt-1"
                      required
                      autoFocus
                    />
                  </div>

                  {/* Materials Required — shown for relevant note types */}
                  {['materials_required', 'work_progress', 'inspection_update'].includes(modalNoteType) && (
                    <div>
                      <label className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                        <Package size={12} /> Materials Required
                      </label>
                      <input
                        type="text"
                        value={modalMaterials}
                        onChange={(e) => setModalMaterials(e.target.value)}
                        placeholder="e.g. Cement, Gravel, Pipes..."
                        className="form-input text-xs mt-1"
                      />
                    </div>
                  )}

                  {/* Estimated Completion */}
                  {['estimated_completion', 'work_progress', 'inspection_update'].includes(modalNoteType) && (
                    <div>
                      <label className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                        <Calendar size={12} /> Estimated Completion Date
                      </label>
                      <input
                        type="date"
                        value={modalEstCompletion}
                        onChange={(e) => setModalEstCompletion(e.target.value)}
                        className="form-input text-xs mt-1"
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>
                  )}

                  {/* Image Upload — shown for resolved and progress updates */}
                  {['resolved', 'wip', 'inspection'].includes(modalType) && (
                    <div>
                      <label className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                        <Upload size={12} />
                        {modalType === 'resolved' ? 'Completion Proof Photos' : 'Progress Photos'}
                        {modalType === 'resolved' && <span className="text-red-500"> *</span>}
                      </label>
                      {/* ─── BUG FIX: Uncontrolled file input with onChange handler ─── */}
                      {/* File inputs cannot be controlled inputs (no value prop) */}
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleImageChange}
                        className="mt-1 block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 dark:file:bg-primary-900/40 dark:file:text-primary-400"
                        required={modalType === 'resolved' && progressImages.length === 0}
                      />
                      {/* Image Previews */}
                      {imagePreviews.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {imagePreviews.map((src, i) => (
                            <div key={i} className="relative group">
                              <img
                                src={src}
                                alt={`Preview ${i + 1}`}
                                className="w-16 h-16 object-cover rounded-lg border-2 border-primary-200"
                              />
                              <button
                                type="button"
                                onClick={() => removeProgressImage(i)}
                                className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600"
                              >
                                <X size={10} />
                              </button>
                            </div>
                          ))}
                          <span className="text-xs text-slate-400 self-center">{imagePreviews.length} file(s) selected</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-gray-800">
                    <button type="button" onClick={closeModal} className="btn btn-secondary btn-sm">
                      Cancel
                    </button>
                    <button type="submit" disabled={statusLoading} className="btn btn-primary btn-sm">
                      {statusLoading ? 'Updating...' : 'Submit Update'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Full-size image preview */}
        {previewSrc && <ImagePreviewModal src={previewSrc} onClose={() => setPreviewSrc(null)} />}
      </div>
    </LayoutWrapper>
  );
}
