import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { createComplaint } from '../../redux/slices/complaintSlice';
import { CitizenLayout } from '../../layouts/AppLayout';
import ImageUploader from '../../components/shared/ImageUploader';
import MapView from '../../components/shared/MapView';
import api from '../../services/api';
import { COMPLAINT_CATEGORIES, SEVERITY_OPTIONS } from '../../utils/constants';
import { AlertTriangle, MapPin, Search, ArrowRight, ArrowLeft, CheckCircle2, AlertCircle, ThumbsUp, UserCheck, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

export default function NewComplaint() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { creating, error } = useSelector((s) => s.complaints);

  const [step, setStep] = useState(1);
  const [images, setImages] = useState([]);
  const [gpsLocation, setGpsLocation] = useState(null);
  const [loadingGps, setLoadingGps] = useState(false);
  const [nearbyComplaints, setNearbyComplaints] = useState([]);
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [hasCheckedDuplicates, setHasCheckedDuplicates] = useState(false);
  const [aiAutoFilled, setAiAutoFilled] = useState(false);
  const [aiLoadingCategory, setAiLoadingCategory] = useState(false);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    defaultValues: {
      title: '',
      description: '',
      category: '',
      subCategory: '',
      severity: 'medium',
      contactPhone: '',
      area: '',
      city: '',
      state: '',
      pincode: '',
    },
  });

  const selectedCategory = watch('category');
  const selectedSubCategory = watch('subCategory');

  // Trigger GPS auto-capture on load of location step
  const captureGps = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    setLoadingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setGpsLocation({ lat: latitude, lng: longitude });
        await reverseGeocode(latitude, longitude);
        setLoadingGps(false);
      },
      (err) => {
        toast.error('Could not auto-capture location. Please select on map.');
        // Set New Delhi Connaught Place coordinates as default fallback so user can interact
        const fallbackLat = 28.6315;
        const fallbackLng = 77.2167;
        setGpsLocation({ lat: fallbackLat, lng: fallbackLng });
        reverseGeocode(fallbackLat, fallbackLng);
        setLoadingGps(false);
      },
      { timeout: 10000 }
    );
  };

  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
      if (response.ok) {
        const data = await response.json();
        const address = data.address || {};
        const area = address.suburb || address.neighbourhood || address.residential || address.village || address.road || 'Connaught Place';
        const city = address.city || address.town || address.municipality || 'New Delhi';
        const state = address.state || 'Delhi';
        const pincode = address.postcode || '110001';

        setValue('area', area);
        setValue('city', city);
        setValue('state', state);
        setValue('pincode', pincode);
        setGpsLocation((prev) => ({
          ...prev,
          address: data.display_name,
          area,
          city,
          state,
          pincode,
        }));
      }
    } catch (err) {
      console.error('Reverse geocoding failed', err);
      setValue('area', 'Connaught Place');
      setValue('city', 'New Delhi');
      setValue('state', 'Delhi');
      setValue('pincode', '110001');
    }
  };

  const handleMapClick = async (latlng) => {
    setGpsLocation({ lat: latlng.lat, lng: latlng.lng });
    toast.loading('Fetching address details...', { id: 'geocode' });
    await reverseGeocode(latlng.lat, latlng.lng);
    toast.dismiss('geocode');
  };

  const checkNearbyDuplicates = async () => {
    const title = watch('title');
    const description = watch('description');
    
    if (!title || !description || title.length < 5 || description.length < 10) return;

    setLoadingNearby(true);
    try {
      const { data } = await api.post('/ai/check-duplicates', { title, description });
      const duplicates = data.similarComplaints || [];
      setNearbyComplaints(duplicates);
      return duplicates;
    } catch (err) {
      console.error('Failed to get semantic duplicates', err);
      return [];
    } finally {
      setLoadingNearby(false);
    }
  };

  const handleUpvoteDuplicate = async (complaintId) => {
    try {
      await api.post(`/complaints/${complaintId}/vote`);
      toast.success('Successfully voted and marked affected! Your feedback has been linked.');
      navigate('/citizen/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to vote');
    }
  };

  const handleNextStep = async () => {
    if (step === 1) {
      const title = watch('title');
      const description = watch('description');
      if (!title || !description) {
        toast.error('Please provide a title and description.');
        return;
      }
      if (images.length === 0) {
        toast.error('Please upload at least one image of the issue.');
        return;
      }
    }
    if (step === 2) {
      if (!gpsLocation) {
        toast.error('Please pin the location on the map.');
        return;
      }

      // Auto-fill category when moving to step 3
      const title = watch('title');
      const description = watch('description');
      setAiLoadingCategory(true);
      const toastId = toast.loading('AI is predicting the best category...', { id: 'ai-fill' });
      
      try {
        const { data } = await api.post('/ai/autofill', { title, description });
        if (data.success && data.category) {
          setValue('category', data.category, { shouldValidate: true });
          await new Promise(resolve => setTimeout(resolve, 300));
          if (data.subCategory) {
            setValue('subCategory', data.subCategory, { shouldValidate: true });
          }
          setAiAutoFilled(true);
          toast.success(`AI classified: ${data.category} → ${data.subCategory || ''}`, { id: toastId, duration: 4000 });
        } else {
          toast.dismiss(toastId);
          toast('AI could not classify — please select manually.', { icon: '🤔' });
        }
      } catch (err) {
        toast.dismiss(toastId);
        console.error('AI autofill failed:', err);
      } finally {
        setAiLoadingCategory(false);
      }

      // Also trigger duplicate check
      if (!hasCheckedDuplicates) {
        checkNearbyDuplicates();
        setHasCheckedDuplicates(true);
      }
    }
    setStep(prev => prev + 1);
  };

  const handlePrevStep = () => {
    setStep(prev => prev - 1);
  };

  const onSubmit = async (data) => {
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('description', data.description);
    formData.append('category', data.category);
    formData.append('subCategory', data.subCategory);
    formData.append('severity', data.severity);
    formData.append('contactPhone', data.contactPhone);
    formData.append(
      'location',
      JSON.stringify({
        lat: gpsLocation.lat,
        lng: gpsLocation.lng,
        address: gpsLocation.address || `${data.area}, ${data.city}`,
        area: data.area,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
      })
    );

    images.forEach((file) => {
      formData.append('images', file);
    });

    const result = await dispatch(createComplaint(formData));
    if (createComplaint.fulfilled.match(result)) {
      toast.success('Complaint submitted and routed successfully!');
      navigate('/citizen/dashboard');
    } else {
      toast.error(error || 'Failed to submit complaint');
    }
  };

  return (
    <CitizenLayout title="Report a Civic Issue">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Step Indicator Header */}
        <div className="flex justify-between items-center bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 p-4 rounded-2xl">
          {[
            { label: 'Issue Details', step: 1 },
            { label: 'Set Location', step: 2 },
            { label: 'Classification', step: 3 },
            { label: 'Review & Submit', step: 4 },
          ].map((s) => (
            <div key={s.step} className="flex items-center gap-2">
              <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all ${
                step === s.step
                  ? 'bg-primary-600 text-white shadow-glow ring-4 ring-primary-100 dark:ring-primary-900/40'
                  : step > s.step
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-100 dark:bg-gray-800 text-slate-400'
              }`}>
                {step > s.step ? <CheckCircle2 size={16} /> : s.step}
              </span>
              <span className={`text-xs font-semibold hidden md:inline ${
                step === s.step ? 'text-primary-600 dark:text-primary-400' : 'text-slate-400'
              }`}>{s.label}</span>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <AnimatePresence mode="wait">
            {/* STEP 1: Issue Details & Image Upload */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="card p-6 space-y-4"
              >
                <div className="border-b pb-3 border-slate-100 dark:border-gray-800">
                  <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white">Step 1: Describe the Issue</h3>
                  <p className="text-xs text-slate-400">Provide details and proof. Our AI will automatically determine the best department for you in Step 3.</p>
                </div>
                
                <div>
                  <label className="form-label">Brief Summary Title</label>
                  <input
                    id="newcomp-title"
                    type="text"
                    placeholder="e.g. Broken road pothole causing traffic"
                    className="form-input"
                    {...register('title', { required: 'Title is required' })}
                  />
                  {errors.title && <p className="form-error">{errors.title.message}</p>}
                </div>

                <div>
                  <label className="form-label">Detailed Description</label>
                  <textarea
                    id="newcomp-description"
                    rows={4}
                    placeholder="Please provide full details of the issue. E.g. Near which landmark? How long has it been broken?"
                    className="form-input"
                    {...register('description', { required: 'Description is required' })}
                  />
                  {errors.description && <p className="form-error">{errors.description.message}</p>}
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-gray-800">
                  <h4 className="form-label mb-2">Upload Complaint Images</h4>
                  <ImageUploader files={images} setFiles={setImages} maxFiles={5} />
                </div>

                <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-gray-800">
                  <button type="button" onClick={handleNextStep} className="btn-primary btn-md">
                    Next: Locate Issue <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 2: Location Map Picker */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="card p-6 space-y-4"
              >
                <div className="border-b pb-3 border-slate-100 dark:border-gray-800 flex justify-between items-start">
                  <div>
                    <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white">Step 2: Locate the Issue</h3>
                    <p className="text-xs text-slate-400">Select where the problem is located. Click 'Auto Capture GPS' or tap on the map to pinpoint.</p>
                  </div>
                  <button
                    type="button"
                    onClick={captureGps}
                    disabled={loadingGps}
                    className="btn bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 hover:bg-primary-200 dark:hover:bg-primary-900/60 btn-sm"
                  >
                    <MapPin size={14} className={loadingGps ? 'animate-pulse' : ''} /> {loadingGps ? 'Capturing...' : 'Auto GPS'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Left Column Map */}
                  <div className="md:col-span-2 space-y-2">
                    <label className="form-label">Map Pin Location (Click/Tap Map to Change Pin)</label>
                    <MapView
                      selectedLocation={gpsLocation}
                      onLocationPick={handleMapClick}
                      zoom={14}
                      center={gpsLocation ? [gpsLocation.lat, gpsLocation.lng] : [28.6139, 77.2090]}
                      interactive={true}
                    />
                  </div>

                  {/* Right Column Location Details Form */}
                  <div className="space-y-4">
                    <label className="form-label">Location Address details (Editable)</label>
                    <div>
                      <label className="text-xs font-semibold text-slate-500">Area/Locality</label>
                      <input id="newcomp-area" type="text" className="form-input text-xs" {...register('area', { required: 'Area is required' })} />
                      {errors.area && <p className="form-error">{errors.area.message}</p>}
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500">City</label>
                      <input id="newcomp-city" type="text" className="form-input text-xs" {...register('city', { required: 'City is required' })} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500">State</label>
                      <input id="newcomp-state" type="text" className="form-input text-xs" {...register('state', { required: 'State is required' })} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-500">Pincode</label>
                      <input id="newcomp-pincode" type="text" className="form-input text-xs" {...register('pincode', { required: 'Pincode is required' })} />
                    </div>
                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-gray-800">
                  <button type="button" onClick={handlePrevStep} className="btn-secondary btn-md">
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button type="button" onClick={handleNextStep} className="btn-primary btn-md">
                    Next: Issue Category <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 3: Category and Info Form + Duplicate detection */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6"
              >
                {/* Form fields */}
                <div className="card p-6 space-y-4 lg:col-span-2">
                  <div className="border-b pb-3 border-slate-100 dark:border-gray-800">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white">Step 3: Issue Classification</h3>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 rounded-full text-xs font-bold flex items-center gap-1">
                        <Sparkles size={12} /> AI Assisted
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Our AI has predicted the best category for you. Please review and adjust if necessary.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="form-label !mb-0">Category</label>
                        {aiLoadingCategory && (
                          <span className="text-[10px] text-primary-500 font-semibold flex items-center gap-1 animate-pulse">
                            <Sparkles size={10} /> AI analyzing...
                          </span>
                        )}
                        {aiAutoFilled && !aiLoadingCategory && (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full">
                            <Sparkles size={10} /> AI Predicted
                          </span>
                        )}
                      </div>
                      <select
                        id="newcomp-category"
                        className="form-select"
                        {...register('category', { required: 'Category is required' })}
                      >
                        <option value="">Select Category</option>
                        {Object.keys(COMPLAINT_CATEGORIES).map((cat) => (
                          <option key={cat} value={cat}>
                            {COMPLAINT_CATEGORIES[cat].label}
                          </option>
                        ))}
                      </select>
                      {errors.category && <p className="form-error">{errors.category.message}</p>}
                    </div>

                    <div>
                      <label className="form-label">Sub-Category</label>
                      <select
                        id="newcomp-subcategory"
                        className="form-select"
                        disabled={!selectedCategory}
                        {...register('subCategory', { required: 'Sub-category is required' })}
                      >
                        <option value="">Select Sub-Category</option>
                        {selectedCategory &&
                          COMPLAINT_CATEGORIES[selectedCategory]?.subCategories.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                      </select>
                      {errors.subCategory && <p className="form-error">{errors.subCategory.message}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="form-label">Severity Level</label>
                      <select id="newcomp-severity" className="form-select" {...register('severity')}>
                        {SEVERITY_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="form-label">Contact Number (Optional)</label>
                      <input
                        id="newcomp-contact"
                        type="tel"
                        placeholder="e.g. +91 9876543210"
                        className="form-input"
                        {...register('contactPhone')}
                      />
                    </div>
                  </div>

                  <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-gray-800">
                    <button type="button" onClick={handlePrevStep} className="btn-secondary btn-md">
                      <ArrowLeft size={16} /> Back
                    </button>
                    <button type="button" onClick={handleNextStep} className="btn-primary btn-md">
                      Review Complaint <ArrowRight size={16} />
                    </button>
                  </div>
                </div>

                {/* Duplicate / Voting sidebar widget */}
                <div className="space-y-4">
                  <div className="card p-5 bg-amber-50/50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/30">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="text-amber-600 mt-0.5 shrink-0" size={18} />
                      <div>
                        <h4 className="font-bold text-slate-800 dark:text-white text-sm">Avoid Duplicate Complaints</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">If neighbors already reported this issue, upvote their complaint instead! It increases priority and aggregates support count.</p>
                      </div>
                    </div>
                  </div>

                  {loadingNearby ? (
                    <div className="skeleton h-32 w-full" />
                  ) : nearbyComplaints.length > 0 ? (
                    <div className="space-y-3">
                      <h4 className="font-semibold text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">⚠️ Nearby Issues Detected ({nearbyComplaints.length})</h4>
                      {nearbyComplaints.map((c) => (
                        <div key={c._id} className="card p-4 border border-orange-200 dark:border-orange-900/30 space-y-3 bg-white dark:bg-gray-900">
                          <div>
                            <p className="text-xs font-semibold text-slate-400">{c.complaintId}</p>
                            <p className="font-bold text-slate-800 dark:text-white text-xs mt-0.5">{c.title}</p>
                            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1 truncate"><MapPin size={10} /> {c.location?.address}</p>
                          </div>
                          <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-gray-800">
                            <span className="text-[11px] text-slate-400 flex items-center gap-1"><UserCheck size={10} /> {c.supportCount} affected</span>
                            <button
                              type="button"
                              onClick={() => handleUpvoteDuplicate(c._id)}
                              className="btn btn-outline btn-sm text-[11px] text-primary-600 hover:text-white hover:bg-primary-600 flex items-center gap-1"
                            >
                              <ThumbsUp size={10} /> I face this too
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    selectedCategory && (
                      <div className="text-center py-8 text-slate-400 text-xs flex flex-col items-center gap-2">
                        <CheckCircle2 size={16} className="text-emerald-500" />
                        No similar issues found nearby. Proceeding with new complaint.
                      </div>
                    )
                  )}
                </div>
              </motion.div>
            )}

            {/* STEP 4: Final Summary Review & Submit */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="card p-6 space-y-6"
              >
                <div className="border-b pb-3 border-slate-100 dark:border-gray-800">
                  <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white">Step 4: Review and Submit</h3>
                  <p className="text-xs text-slate-400">Please review all submitted information before finalizing routing.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Summary details */}
                  <div className="space-y-4">
                    <div>
                      <span className="text-xs text-slate-400">Category & Type</span>
                      <p className="font-bold text-slate-800 dark:text-white text-base">
                        {COMPLAINT_CATEGORIES[watch('category')] && (
                          <span className="inline-flex items-center">
                            {(() => {
                              const Icon = COMPLAINT_CATEGORIES[watch('category')].icon;
                              return <Icon size={16} className="mr-1 inline" />;
                            })()}
                          </span>
                        )}
                        {watch('category')} — {watch('subCategory')}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400">Title Summary</span>
                      <p className="font-bold text-slate-800 dark:text-white text-sm">{watch('title')}</p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400">Location Area</span>
                      <p className="text-slate-700 dark:text-slate-300 text-sm">
                        📍 {watch('area')}, {watch('city')}, {watch('state')} - {watch('pincode')}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400">Severity</span>
                      <p className="text-sm font-semibold capitalize text-slate-700 dark:text-slate-300">
                        {watch('severity')}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400">Detailed Description</span>
                      <p className="text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-gray-800/50 p-3 rounded-xl whitespace-pre-wrap">
                        {watch('description')}
                      </p>
                    </div>
                  </div>

                  {/* Pictures uploaded summary */}
                  <div className="space-y-4">
                    <span className="text-xs text-slate-400">Images Proof ({images.length})</span>
                    <div className="grid grid-cols-3 gap-2">
                      {images.map((img, i) => (
                        <div key={i} className="aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-gray-800">
                          <img src={img.preview} alt="upload" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>

                    <div className="p-4 bg-primary-50/50 dark:bg-primary-900/10 border border-primary-100 dark:border-primary-900/30 rounded-2xl text-xs space-y-2">
                      <p className="font-bold text-primary-800 dark:text-primary-300 flex items-center gap-1.5">
                        🏛️ Intelligent Department Routing
                      </p>
                      <p className="text-primary-700 dark:text-primary-400">
                        Based on your category choice <strong>({watch('category')})</strong>, this issue will be routed to the{' '}
                        <strong>
                          {COMPLAINT_CATEGORIES[watch('category')]?.department === 'PWD' ? 'Public Works Department' :
                           COMPLAINT_CATEGORIES[watch('category')]?.department === 'JALBOARD' ? 'Delhi Jal Board / State Jal Shakti' :
                           COMPLAINT_CATEGORIES[watch('category')]?.department === 'DISCOM' ? 'DISCOM / Electricity Department' :
                           COMPLAINT_CATEGORIES[watch('category')]?.department === 'SANITATION' ? 'Municipal Corporation Sanitation' :
                           COMPLAINT_CATEGORIES[watch('category')]?.department === 'DRAINAGE' ? 'Storm Water Drain Department' :
                           COMPLAINT_CATEGORIES[watch('category')]?.department === 'INFRASTRUCTURE' ? 'Urban Local Body - Public Infrastructure' :
                           COMPLAINT_CATEGORIES[watch('category')]?.department === 'PARKS' ? 'Horticulture Department' :
                           COMPLAINT_CATEGORIES[watch('category')]?.department === 'TRAFFIC' ? 'Traffic Police & Engineering' :
                           'CPGRAMS Grievance Cell'}
                        </strong>.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between pt-6 border-t border-slate-100 dark:border-gray-800">
                  <button type="button" onClick={handlePrevStep} className="btn-secondary btn-md">
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button type="submit" disabled={creating} className="btn-primary btn-md px-6">
                    {creating ? 'Submitting...' : 'Submit Complaint ✓'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </div>
    </CitizenLayout>
  );
}
