import { useEffect, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { io } from 'socket.io-client';
import { patchMapComplaint, updateMapComplaintSupport, insertMapComplaint } from '../redux/slices/complaintSlice';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

export const useMapSocket = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    // Connect to Socket.IO server
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
      console.log('GIS Map Socket connected:', socket.id);
    });

    // Handle incoming events and dispatch to Redux to update map markers
    socket.on('new_complaint', (data) => {
      dispatch(insertMapComplaint(data));
    });

    socket.on('complaint_updated', (data) => {
      dispatch(patchMapComplaint(data));
    });

    socket.on('support_updated', (data) => {
      dispatch(updateMapComplaintSupport({
        _id: data._id,
        supportCount: data.supportCount,
        priority: data.priority,
      }));
    });

    socket.on('disconnect', () => {
      console.log('GIS Map Socket disconnected');
    });

    return () => {
      socket.disconnect();
    };
  }, [dispatch]);
};
