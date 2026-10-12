import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import 'leaflet.heat';

const PRIORITY_COLORS = { critical: '#EF4444', high: '#F97316', medium: '#F59E0B', low: '#22C55E' };
const STATUS_COLORS = {
  pending: '#F59E0B', // amber
  assigned_dept: '#3B82F6', // blue
  assigned_officer: '#6366F1', // indigo
  inspection: '#A855F7', // purple
  wip: '#F97316', // orange
  resolved: '#10B981', // emerald
  verified: '#14B8A6', // teal
  rejected: '#EF4444', // red
  escalated: '#E11D48', // rose
};
const CATEGORY_EMOJIS = { Road: '🛣️', Water: '💧', Electricity: '⚡', Sanitation: '🗑️', Drainage: '🌊', Infrastructure: '🏗️', Parks: '🌳', Traffic: '🚦', Others: '📋' };

const createCustomIcon = (statusColor, priorityColor, emoji, isTrending) => {
  const size = isTrending ? 48 : 36;
  const shadowSize = isTrending ? '0 4px 12px rgba(0,0,0,0.5)' : '0 2px 8px rgba(0,0,0,0.3)';
  const starBadge = isTrending ? `<div style="position:absolute;top:-8px;right:-8px;background:#FBBF24;color:white;border-radius:50%;width:20px;height:20px;display:flex;align-items:center;justify-content:center;font-size:12px;border:2px solid white;z-index:10;">⭐</div>` : '';

  return L.divIcon({
    html: `<div style="position:relative;">
      ${starBadge}
      <div style="background:${statusColor};width:${size}px;height:${size}px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid ${isTrending ? '#FBBF24' : 'white'};box-shadow:${shadowSize};display:flex;align-items:center;justify-content:center;">
        <span style="transform:rotate(45deg);font-size:${isTrending ? 20 : 16}px;">${emoji}</span>
      </div>
      <div style="position:absolute;bottom:-6px;left:50%;transform:translateX(-50%);width:8px;height:8px;border-radius:50%;background:${priorityColor};border:2px solid white;"></div>
    </div>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
  });
};

const SmartGisMap = ({ complaints, heatmapMode, onComplaintClick, selectedComplaintId }) => {
  const map = useMap();
  const clusterGroupRef = useRef(null);
  const heatLayerRef = useRef(null);
  const hasFitBoundsRef = useRef(false);

  // Invalidate map size on mount / layout render so tiles never get cut off or stay grey
  useEffect(() => {
    if (!map) return;
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 250);
    return () => clearTimeout(timer);
  }, [map]);

  // Auto-fit bounds to visible complaints on initial load if no specific zoom target
  useEffect(() => {
    if (!map || selectedComplaintId || hasFitBoundsRef.current) return;
    const validCoords = complaints
      .filter(c => c.location?.lat && c.location?.lng)
      .map(c => [c.location.lat, c.location.lng]);

    if (validCoords.length > 0) {
      try {
        const bounds = L.latLngBounds(validCoords);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
        hasFitBoundsRef.current = true;
      } catch (err) {
        // fallback
      }
    }
  }, [map, complaints, selectedComplaintId]);

  // Handle markers and clustering
  useEffect(() => {
    if (!map) return;

    if (heatmapMode) {
      if (clusterGroupRef.current) map.removeLayer(clusterGroupRef.current);
      return;
    }

    if (heatLayerRef.current) map.removeLayer(heatLayerRef.current);

    if (!clusterGroupRef.current) {
      clusterGroupRef.current = L.markerClusterGroup({
        chunkedLoading: true,
        maxClusterRadius: 55,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
        iconCreateFunction: (cluster) => {
          const count = cluster.getChildCount();
          let sizeClass = 'cluster-bubble-small';
          let dim = 42;
          if (count > 10) {
            sizeClass = 'cluster-bubble-medium';
            dim = 50;
          }
          if (count > 50) {
            sizeClass = 'cluster-bubble-large';
            dim = 60;
          }

          return L.divIcon({
            html: `<span>${count}</span>`,
            className: `custom-cluster-bubble ${sizeClass}`,
            iconSize: [dim, dim],
            iconAnchor: [dim / 2, dim / 2]
          });
        }
      });
    }

    clusterGroupRef.current.clearLayers();

    const markers = complaints.map(c => {
      if (!c.location?.lat || !c.location?.lng) return null;
      
      const statusColor = STATUS_COLORS[c.status] || '#6B7280';
      const priorityColor = PRIORITY_COLORS[c.priority] || '#6B7280';
      const emoji = CATEGORY_EMOJIS[c.category] || '📋';
      const isTrending = c.supportCount >= 10;

      const marker = L.marker([c.location.lat, c.location.lng], {
        icon: createCustomIcon(statusColor, priorityColor, emoji, isTrending),
        complaintId: c._id // attach id for easy reference
      });

      marker.on('click', () => {
        if (onComplaintClick) onComplaintClick(c._id);
        
        // Build popup HTML manually
        const imageUrl = c.images?.[0] ? 
          (c.images[0].startsWith('http') ? c.images[0] : `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}${c.images[0]}`) 
          : 'https://via.placeholder.com/300x150?text=No+Image';

        const officerText = c.assignedOfficer ? `👨‍🔧 ${c.assignedOfficer.name}` : '⏳ Unassigned';
        
        const popupContent = `
          <div style="min-width:240px; font-family: 'Inter', sans-serif;">
            <div style="height:120px; width:100%; border-radius:8px; overflow:hidden; margin-bottom:12px; background:#f1f5f9;">
              <img src="${imageUrl}" style="width:100%; height:100%; object-fit:cover;" onerror="this.src='https://via.placeholder.com/300x150?text=Image+Error'" />
            </div>
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:4px;">
              <span style="font-size:10px; font-weight:700; color:#94a3b8; text-transform:uppercase;">${c.complaintId}</span>
              <span style="font-size:10px; font-weight:700; color:${statusColor}; background:${statusColor}15; padding:2px 8px; border-radius:12px;">${c.status.replace('_', ' ').toUpperCase()}</span>
            </div>
            <h4 style="font-weight:700; font-size:14px; margin:0 0 6px 0; color:#1e293b; line-height:1.3;">${c.title}</h4>
            <div style="font-size:11px; color:#64748b; margin-bottom:4px; display:flex; align-items:center; gap:4px;">
              <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${c.department?.colorCode || '#3b82f6'}"></span>
              ${c.department?.name || 'Routing...'}
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:12px; padding-top:12px; border-top:1px solid #e2e8f0;">
              <span style="font-size:11px; font-weight:600; color:#475569;">${officerText}</span>
              <span style="font-size:12px; font-weight:700; color:#0ea5e9;">👍 ${c.supportCount}</span>
            </div>
            <a href="/complaints/${c._id}" style="display:block; text-align:center; background:#0ea5e9; color:white; padding:8px; border-radius:8px; font-weight:600; font-size:12px; text-decoration:none; margin-top:12px;">View Details →</a>
          </div>
        `;
        
        marker.bindPopup(popupContent, { minWidth: 260 }).openPopup();
      });

      return marker;
    }).filter(Boolean);

    clusterGroupRef.current.addLayers(markers);
    map.addLayer(clusterGroupRef.current);

    // Auto-zoom if selectedComplaintId is set
    if (selectedComplaintId) {
      const selected = markers.find(m => m.options.complaintId === selectedComplaintId);
      if (selected) {
        const latlng = selected.getLatLng();
        map.flyTo(latlng, 17, { animate: true, duration: 1.5 });
        setTimeout(() => selected.fire('click'), 1600); // open popup after zoom
      }
    }

  }, [map, complaints, heatmapMode, onComplaintClick, selectedComplaintId]);

  // Handle Heatmap Layer
  useEffect(() => {
    if (!map || !heatmapMode) {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
      }
      return;
    }

    if (clusterGroupRef.current) map.removeLayer(clusterGroupRef.current);

    const heatPoints = complaints
      .filter(c => c.location?.lat && c.location?.lng)
      .map(c => {
        // Intensity based on supportCount + priority
        const baseIntensity = 0.4;
        const supportIntensity = Math.min((c.supportCount || 0) / 50, 0.5); // max 0.5 from support
        const priorityMult = c.priority === 'critical' ? 1.5 : c.priority === 'high' ? 1.2 : 1.0;
        return [c.location.lat, c.location.lng, Math.min((baseIntensity + supportIntensity) * priorityMult, 1.0)];
      });

    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
    }

    heatLayerRef.current = L.heatLayer(heatPoints, {
      radius: 35,
      blur: 25,
      maxZoom: 14,
      gradient: {
        0.4: 'blue',
        0.6: 'cyan',
        0.7: 'lime',
        0.8: 'yellow',
        1.0: 'red'
      }
    }).addTo(map);

  }, [map, complaints, heatmapMode]);

  return null; // This component just manages Leaflet layers
};

export default SmartGisMap;
