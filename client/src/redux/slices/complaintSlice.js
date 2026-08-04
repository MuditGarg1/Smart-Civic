import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchComplaints = createAsyncThunk('complaints/fetchAll', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/complaints', { params });
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch complaints');
  }
});

export const fetchPublicComplaints = createAsyncThunk('complaints/fetchPublic', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/complaints/public', { params });
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch public complaints');
  }
});

export const fetchMapComplaints = createAsyncThunk('complaints/fetchMap', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/complaints/map', { params });
    return data.complaints;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch map complaints');
  }
});

export const fetchComplaintById = createAsyncThunk('complaints/fetchById', async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.get(`/complaints/${id}`);
    return data.complaint;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch complaint');
  }
});

export const createComplaint = createAsyncThunk('complaints/create', async (formData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/complaints', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.complaint;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to create complaint');
  }
});

// Fixed: properly build FormData with File objects
export const updateComplaintStatus = createAsyncThunk('complaints/updateStatus', async ({ id, status, remarks, images, noteType, materialsRequired, estimatedCompletion }, { rejectWithValue }) => {
  try {
    const formData = new FormData();
    if (status) formData.append('status', status);
    if (remarks) formData.append('remarks', remarks);
    if (noteType) formData.append('noteType', noteType);
    if (materialsRequired) formData.append('materialsRequired', materialsRequired);
    if (estimatedCompletion) formData.append('estimatedCompletion', estimatedCompletion);
    // Append each File object individually
    if (images && images.length > 0) {
      images.forEach(file => formData.append('images', file));
    }
    const { data } = await api.put(`/complaints/${id}/status`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.complaint;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to update status');
  }
});

export const assignOfficer = createAsyncThunk('complaints/assignOfficer', async ({ id, ...body }, { rejectWithValue }) => {
  try {
    const { data } = await api.put(`/complaints/${id}/assign-officer`, body);
    return data.complaint;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to assign officer');
  }
});

// Toggle vote — backend now returns hasVoted
export const voteComplaint = createAsyncThunk('complaints/vote', async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.post(`/complaints/${id}/vote`);
    return { id, supportCount: data.supportCount, hasVoted: data.hasVoted, priority: data.priority };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to vote');
  }
});

export const submitFeedback = createAsyncThunk('complaints/feedback', async ({ id, rating, feedback }, { rejectWithValue }) => {
  try {
    const { data } = await api.post(`/complaints/${id}/feedback`, { rating, feedback });
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to submit feedback');
  }
});

const complaintSlice = createSlice({
  name: 'complaints',
  initialState: {
    complaints: [],
    publicComplaints: [],
    mapComplaints: [],
    current: null,
    total: 0,
    pages: 1,
    page: 1,
    publicTotal: 0,
    publicPages: 1,
    loading: false,
    publicLoading: false,
    error: null,
    creating: false,
  },
  reducers: {
    clearCurrent: (state) => { state.current = null; },
    clearError: (state) => { state.error = null; },
    insertMapComplaint: (state, action) => {
      state.mapComplaints.unshift(action.payload);
    },
    patchMapComplaint: (state, action) => {
      const idx = state.mapComplaints.findIndex(c => c._id === action.payload._id);
      if (idx !== -1) {
        state.mapComplaints[idx] = { ...state.mapComplaints[idx], ...action.payload };
      }
    },
    updateMapComplaintSupport: (state, action) => {
      const idx = state.mapComplaints.findIndex(c => c._id === action.payload._id);
      if (idx !== -1) {
        state.mapComplaints[idx].supportCount = action.payload.supportCount;
        if (action.payload.priority) state.mapComplaints[idx].priority = action.payload.priority;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // My complaints
      .addCase(fetchComplaints.pending, (s) => { s.loading = true; s.error = null; })
      .addCase(fetchComplaints.fulfilled, (s, a) => {
        s.loading = false;
        s.complaints = a.payload.complaints;
        s.total = a.payload.total;
        s.pages = a.payload.pages;
        s.page = a.payload.page;
      })
      .addCase(fetchComplaints.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
      // Public complaints
      .addCase(fetchPublicComplaints.pending, (s) => { s.publicLoading = true; })
      .addCase(fetchPublicComplaints.fulfilled, (s, a) => {
        s.publicLoading = false;
        s.publicComplaints = a.payload.complaints;
        s.publicTotal = a.payload.total;
        s.publicPages = a.payload.pages;
      })
      .addCase(fetchPublicComplaints.rejected, (s) => { s.publicLoading = false; })
      // Map complaints
      .addCase(fetchMapComplaints.fulfilled, (s, a) => {
        s.mapComplaints = a.payload;
      })
      // Single complaint
      .addCase(fetchComplaintById.pending, (s) => { s.loading = true; s.current = null; })
      .addCase(fetchComplaintById.fulfilled, (s, a) => { s.loading = false; s.current = a.payload; })
      .addCase(fetchComplaintById.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
      // Create
      .addCase(createComplaint.pending, (s) => { s.creating = true; s.error = null; })
      .addCase(createComplaint.fulfilled, (s, a) => { s.creating = false; s.complaints.unshift(a.payload); })
      .addCase(createComplaint.rejected, (s, a) => { s.creating = false; s.error = a.payload; })
      // Status update
      .addCase(updateComplaintStatus.fulfilled, (s, a) => {
        const idx = s.complaints.findIndex(c => c._id === a.payload._id);
        if (idx !== -1) s.complaints[idx] = a.payload;
        if (s.current?._id === a.payload._id) s.current = a.payload;
      })
      // Assign officer
      .addCase(assignOfficer.fulfilled, (s, a) => {
        const idx = s.complaints.findIndex(c => c._id === a.payload._id);
        if (idx !== -1) s.complaints[idx] = a.payload;
        if (s.current?._id === a.payload._id) s.current = a.payload;
      })
      // Vote toggle — update supportCount and votes on current
      .addCase(voteComplaint.fulfilled, (s, a) => {
        const { id, supportCount, hasVoted } = a.payload;
        if (s.current && (s.current._id === id || s.current.id === id)) {
          s.current.supportCount = supportCount;
          // We don't have user id here easily, but the UI will re-fetch or use hasVoted from response
        }
        // Update in list too
        const idx = s.publicComplaints.findIndex(c => c._id === id);
        if (idx !== -1) s.publicComplaints[idx] = { ...s.publicComplaints[idx], supportCount };
        const myIdx = s.complaints.findIndex(c => c._id === id);
        if (myIdx !== -1) s.complaints[myIdx] = { ...s.complaints[myIdx], supportCount };
      });
  },
});

export const { clearCurrent, clearError, insertMapComplaint, patchMapComplaint, updateMapComplaintSupport } = complaintSlice.actions;
export default complaintSlice.reducer;
