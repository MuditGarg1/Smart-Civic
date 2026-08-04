import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchDepartments = createAsyncThunk('departments/fetch', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/departments');
    return data.departments;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

export const fetchDeptStats = createAsyncThunk('departments/stats', async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.get(`/departments/${id}/stats`);
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message);
  }
});

const departmentSlice = createSlice({
  name: 'departments',
  initialState: { departments: [], stats: null, loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDepartments.pending, (s) => { s.loading = true; })
      .addCase(fetchDepartments.fulfilled, (s, a) => { s.loading = false; s.departments = a.payload; })
      .addCase(fetchDepartments.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
      .addCase(fetchDeptStats.fulfilled, (s, a) => { s.stats = a.payload; });
  },
});

export default departmentSlice.reducer;
