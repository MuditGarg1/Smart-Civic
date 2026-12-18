import { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { fetchMapComplaints, voteComplaint } from '../../redux/slices/complaintSlice';
import { useMapSocket } from '../../hooks/useMapSocket';
import { AppLayout } from '../../layouts/AppLayout';
import { MapContainer, TileLayer } from 'react-leaflet';
import SmartGisMap from '../../components/map/SmartGisMap';
import { COMPLAINT_CATEGORIES, STATUS_CONFIG } from '../../utils/constants';
import { MapPin, Search, Filter, Layers, Flame, Globe, CheckCircle2, TrendingUp, ChevronRight, X, Image as ImageIcon, ThumbsUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import 'leaflet/dist/leaflet.css';

// Public Feed Image Card Component
const ComplaintFeedCard = ({ c, onZoom, onVote }) => {
  const isTrending = c.supportCount >= 10;
  const imgUrl = c.images?.[0] ? 
    (c.images[0].startsWith('http') ? c.images[0] : `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}${c.images[0]}`) 
    : null;

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-gray-800 hover:shadow-md transition-all">
      {imgUrl ? (
        <div className="h-40 w-full overflow-hidden relative group">
          <img src={imgUrl} alt="issue" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
          {isTrending && (
            <div className="absolute top-3 right-3 bg-amber-400 text-white text-xs font-bold px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm">
              <Flame size={12} /> Trending
            </div>
          )}
        </div>
      ) : (
        <div className="h-20 w-full bg-slate-100 dark:bg-gray-800 flex items-center justify-center text-slate-400">
          <ImageIcon size={24} />
        </div>
      )}
      <div className="p-4 space-y-3">
        <div className="flex justify-between items-start gap-2">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{c.complaintId}</span>
            <h4 className="font-bold text-slate-800 dark:text-white text-sm line-clamp-2 mt-0.5">{c.title}</h4>
          </div>
          <span className="shrink-0 text-[10px] font-semibold px-2 py-1 rounded-lg capitalize" style={{ backgroundColor: `${STATUS_CONFIG[c.status]?.color}20`, color: STATUS_CONFIG[c.status]?.color }}>
            {c.status.replace('_', ' ')}
          </span>
        </div>
        
        <div className="text-xs text-slate-500 flex items-center gap-1">
          <MapPin size={12} /> {c.location?.area}, {c.location?.city}
        </div>
        
        <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-gray-800">
          <button 
            onClick={(e) => { e.stopPropagation(); onVote(c._id); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold text-xs transition-colors ${
              c.hasVoted ? 'bg-primary-50 text-primary-600 border border-primary-200' : 'bg-slate-50 dark:bg-gray-800 text-slate-500 hover:bg-slate-100 hover:text-slate-700'
            }`}
          >
            👍 {c.supportCount || 0}
          </button>
          
          <div className="flex items-center gap-2">
            <button onClick={() => onZoom(c._id)} className="btn btn-outline btn-sm text-[10px] h-7 px-2">
              <MapPin size={10} className="mr-1" /> Map
            </button>
            <Link to={`/complaints/${c._id}`} className="btn-primary btn-sm text-[10px] h-7 px-2">
              Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};


export default function GisMapPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector(s => s.auth);
  const { mapComplaints, loading } = useSelector(s => s.complaints);

  // Parse URL query for selected complaint (e.g., from Dashboard)
  const queryParams = new URLSearchParams(location.search);
  const initialZoomId = queryParams.get('zoomTo');

  const [activeTab, setActiveTab] = useState('map'); // map, feed, trending
  const [heatmapMode, setHeatmapMode] = useState(false);
  const [selectedComplaintId, setSelectedComplaintId] = useState(initialZoomId);

  // Filters
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState(''); // Default to all time so all complaints show
  const [showResolved, setShowResolved] = useState(false);

  // Connect Real-Time Socket
  useMapSocket();

  // Initial load
  useEffect(() => {
    dispatch(fetchMapComplaints({
      dateRange: filterDate,
      showResolved: showResolved ? 'true' : 'false'
    }));
  }, [dispatch, filterDate, showResolved]);

  // Client-side filtering logic
  const filteredComplaints = useMemo(() => {
    return mapComplaints.filter(c => {
      if (filterDept && c.department?._id !== filterDept && c.department?.code !== filterDept) return false;
      if (filterStatus && c.status !== filterStatus) return false;
      if (search) {
        const term = search.toLowerCase();
        return (
          c.complaintId?.toLowerCase().includes(term) ||
          c.title?.toLowerCase().includes(term) ||
          c.location?.area?.toLowerCase().includes(term) ||
          c.location?.pincode?.includes(term)
        );
      }
      return true;
    });
  }, [mapComplaints, filterDept, filterStatus, search]);

  const trendingComplaints = useMemo(() => {
    return [...filteredComplaints].sort((a, b) => {
      // Score = (support x 3) - (age in days x 0.5)
      const ageA = (new Date() - new Date(a.createdAt)) / (1000 * 60 * 60 * 24);
      const ageB = (new Date() - new Date(b.createdAt)) / (1000 * 60 * 60 * 24);
      const scoreA = ((a.supportCount || 0) * 3) - (ageA * 0.5);
      const scoreB = ((b.supportCount || 0) * 3) - (ageB * 0.5);
      return scoreB - scoreA;
    }).slice(0, 15);
  }, [filteredComplaints]);

  const handleVote = async (id) => {
    try {
      await dispatch(voteComplaint(id)).unwrap();
      toast.success('Vote recorded!');
      // Socket will update the UI automatically for all clients
    } catch (err) {
      toast.error('Failed to vote');
    }
  };

  const zoomToMap = (id) => {
    setActiveTab('map');
    setSelectedComplaintId(id);
    // Reset ID after a delay so it can be re-triggered later if needed
    setTimeout(() => setSelectedComplaintId(null), 2000);
  };

  return (
    <AppLayout title="Smart GIS Dashboard" role={user?.role}>
      <div className="h-[calc(100vh-6rem)] -mt-6 -mx-6 md:-mx-8 flex flex-col relative overflow-hidden">
        
        {/* Top Filter Bar */}
        <div className="bg-white dark:bg-gray-900 border-b border-slate-200 dark:border-gray-800 p-3 md:p-4 z-20 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          
          {/* Tabs */}
          <div className="flex bg-slate-100 dark:bg-gray-800 p-1 rounded-xl shrink-0 w-full md:w-auto">
            <button onClick={() => setActiveTab('map')} className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'map' ? 'bg-white dark:bg-gray-900 shadow-sm text-primary-600' : 'text-slate-500'}`}>
              <Globe size={16} /> Map
            </button>
            <button onClick={() => setActiveTab('feed')} className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'feed' ? 'bg-white dark:bg-gray-900 shadow-sm text-primary-600' : 'text-slate-500'}`}>
              <Layers size={16} /> Feed
            </button>
            <button onClick={() => setActiveTab('trending')} className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'trending' ? 'bg-white dark:bg-gray-900 shadow-sm text-primary-600' : 'text-slate-500'}`}>
              <Flame size={16} /> Trending
            </button>
          </div>

          {/* Filters (Hidden in Trending) */}
          {activeTab !== 'trending' && (
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search ID, Area, Pincode..." 
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="form-input text-xs pl-8 h-9 w-40 md:w-56"
                />
              </div>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="form-select text-xs h-9 py-0">
                <option value="">All Statuses</option>
                {Object.keys(STATUS_CONFIG).map(s => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
              </select>
              <select value={filterDate} onChange={e => setFilterDate(e.target.value)} className="form-select text-xs h-9 py-0 hidden md:block">
                <option value="">All Time</option>
                <option value="30">Last 30 Days</option>
                <option value="90">Last 90 Days</option>
                <option value="7">Last 7 Days</option>
              </select>
            </div>
          )}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 relative bg-slate-50 dark:bg-gray-950 overflow-hidden">
          
          {/* MAP TAB */}
          <div className={`absolute inset-0 transition-opacity duration-300 ${activeTab === 'map' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
            
            {/* Map Action Buttons Overlays */}
            <div className="absolute top-4 right-4 z-[400] flex flex-col gap-2">
              <button 
                onClick={() => setHeatmapMode(!heatmapMode)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs shadow-lg transition-all ${heatmapMode ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white' : 'bg-white dark:bg-gray-800 text-slate-700 dark:text-white border border-slate-200 dark:border-gray-700'}`}
              >
                {heatmapMode ? <Layers size={16} /> : <Flame size={16} className="text-orange-500" />}
                {heatmapMode ? 'Switch to Cluster Mode' : 'Toggle Heatmap View'}
              </button>
              
              <button 
                onClick={() => setShowResolved(!showResolved)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs shadow-md transition-all bg-white dark:bg-gray-800 text-slate-700 dark:text-white border border-slate-200 dark:border-gray-700`}
              >
                <CheckCircle2 size={14} className={showResolved ? 'text-emerald-500' : 'text-slate-400'} />
                {showResolved ? 'Hide Resolved Issues' : 'Show Resolved Issues'}
              </button>
            </div>

            <MapContainer 
              center={[28.6139, 77.2090]} 
              zoom={11} 
              style={{ height: '100%', width: '100%', minHeight: '500px' }}
              zoomControl={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxZoom={19}
              />
              <SmartGisMap 
                complaints={filteredComplaints} 
                heatmapMode={heatmapMode} 
                selectedComplaintId={selectedComplaintId}
              />
            </MapContainer>
            
            {/* Stats Overlay floating bottom left */}
            <div className="absolute bottom-6 left-6 z-[400] bg-white/90 dark:bg-gray-900/90 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-slate-200/50 dark:border-gray-800/50 hidden md:block">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-200 dark:border-gray-700">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Live System Monitor</span>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                <div>
                  <p className="text-[10px] text-slate-400">Total Visible</p>
                  <p className="font-display font-bold text-lg">{filteredComplaints.length}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">Total Supports</p>
                  <p className="font-display font-bold text-lg text-primary-600">
                    {filteredComplaints.reduce((acc, c) => acc + (c.supportCount || 0), 0)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* PUBLIC FEED TAB */}
          {activeTab === 'feed' && (
            <div className="absolute inset-0 z-20 bg-slate-50 dark:bg-gray-950 overflow-y-auto p-4 md:p-8">
              <div className="max-w-6xl mx-auto">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-display font-bold text-slate-800 dark:text-white">Public Feed</h2>
                    <p className="text-sm text-slate-500 mt-1">Browse all reported civic issues in the region.</p>
                  </div>
                  <div className="text-sm font-semibold text-slate-400 bg-white dark:bg-gray-900 px-4 py-2 rounded-xl shadow-sm">
                    {filteredComplaints.length} Issues Found
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredComplaints.map(c => (
                    <ComplaintFeedCard key={c._id} c={c} onZoom={zoomToMap} onVote={handleVote} />
                  ))}
                  {filteredComplaints.length === 0 && (
                    <div className="col-span-full py-20 text-center text-slate-500">
                      <Search size={40} className="mx-auto mb-4 opacity-30" />
                      <p className="text-lg font-bold text-slate-700 dark:text-slate-300">No issues found matching criteria</p>
                      <p className="text-sm mt-1">Try adjusting your filters or search terms.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TRENDING TAB */}
          {activeTab === 'trending' && (
            <div className="absolute inset-0 z-20 bg-slate-50 dark:bg-gray-950 overflow-y-auto p-4 md:p-8">
              <div className="max-w-4xl mx-auto space-y-6">
                <div className="p-6 bg-gradient-to-r from-amber-500 to-orange-500 rounded-3xl text-white shadow-glow flex flex-col md:flex-row justify-between items-center gap-4">
                  <div>
                    <h2 className="text-2xl font-display font-black flex items-center gap-2">
                      <Flame className="fill-white" /> Trending Civic Issues
                    </h2>
                    <p className="text-amber-50 text-sm mt-1 font-medium">
                      These issues have the highest community support and urgency scores.
                    </p>
                  </div>
                  <button onClick={() => zoomToMap(trendingComplaints[0]?._id)} className="btn bg-white text-orange-600 hover:bg-orange-50 font-bold shrink-0">
                    <MapPin size={16} /> View #1 on Map
                  </button>
                </div>

                <div className="space-y-4">
                  {trendingComplaints.map((c, i) => (
                    <div key={c._id} className="bg-white dark:bg-gray-900 rounded-2xl p-4 md:p-5 flex flex-col md:flex-row gap-4 border border-slate-200 dark:border-gray-800 hover:border-amber-300 dark:hover:border-amber-700 transition-colors group">
                      
                      {/* Rank Badge */}
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-display font-black text-xl shrink-0 ${
                        i === 0 ? 'bg-amber-400 text-white shadow-glow' : 
                        i === 1 ? 'bg-slate-300 text-slate-700' : 
                        i === 2 ? 'bg-amber-700 text-white' : 
                        'bg-slate-100 dark:bg-gray-800 text-slate-400'
                      }`}>
                        #{i + 1}
                      </div>

                      {/* Image */}
                      {c.images?.[0] ? (
                        <div className="w-full md:w-32 h-32 md:h-20 rounded-xl overflow-hidden shrink-0">
                          <img src={c.images[0].startsWith('http') ? c.images[0] : `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}${c.images[0]}`} className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-full md:w-32 h-32 md:h-20 rounded-xl bg-slate-100 dark:bg-gray-800 flex items-center justify-center text-slate-400 shrink-0">
                          <ImageIcon size={20} />
                        </div>
                      )}

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h4 className="font-bold text-slate-800 dark:text-white text-base md:text-lg truncate group-hover:text-primary-600 transition-colors">
                            <Link to={`/complaints/${c._id}`}>{c.title}</Link>
                          </h4>
                          <span className="shrink-0 text-[10px] font-bold px-2 py-1 rounded-lg" style={{ backgroundColor: `${STATUS_CONFIG[c.status]?.color}20`, color: STATUS_CONFIG[c.status]?.color }}>
                            {c.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mb-3 truncate flex items-center gap-1"><MapPin size={10} className="shrink-0" /> {c.location?.address}</p>
                        <div className="flex items-center gap-4 text-xs font-semibold">
                          <span className="text-amber-500 flex items-center gap-1"><ThumbsUp size={14} className="fill-amber-500" /> {c.supportCount} Supports</span>
                          <span className="text-slate-400 flex items-center gap-1"><CheckCircle2 size={14} /> Dept: {c.department?.name || 'Routing'}</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex md:flex-col justify-end gap-2 shrink-0 border-t md:border-t-0 md:border-l border-slate-100 dark:border-gray-800 pt-3 md:pt-0 md:pl-4 mt-3 md:mt-0">
                        <button onClick={() => handleVote(c._id)} className="btn-secondary btn-sm flex-1 md:flex-none">
                          <ThumbsUp size={14} /> Upvote
                        </button>
                        <button onClick={() => zoomToMap(c._id)} className="btn-outline btn-sm flex-1 md:flex-none">
                          <MapPin size={14} /> View Map
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </AppLayout>
  );
}
