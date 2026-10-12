import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { MapPin, Users } from 'lucide-react';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const createCustomIcon = (color = '#3B82F6') => {
  return L.divIcon({
    html: `<div style="background:${color};width:36px;height:36px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;">
      <span style="display:block;width:12px;height:12px;background:white;border-radius:50%;"></span>
    </div>`,
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36],
  });
};

// Click handler for location picking
const LocationPicker = ({ onLocationPick }) => {
  useMapEvents({
    click(e) {
      onLocationPick && onLocationPick(e.latlng);
    },
  });
  return null;
};

const MapView = ({
  center = [28.6139, 77.2090], // New Delhi default
  zoom = 12,
  height = '400px',
  complaints = [],
  selectedLocation = null,
  onLocationPick = null,
  interactive = false,
}) => {
  const PRIORITY_COLORS = { critical: '#EF4444', high: '#F97316', medium: '#F59E0B', low: '#22C55E' };

  return (
    <div className="map-container" style={{ height }}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={interactive}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        {onLocationPick && <LocationPicker onLocationPick={onLocationPick} />}

        {/* Selected/pin location */}
        {selectedLocation && (
          <Marker
            position={[selectedLocation.lat, selectedLocation.lng]}
            icon={createCustomIcon('#3B82F6')}
          >
            <Popup>
              <div className="p-1 text-sm">
                <strong>Selected Location</strong>
                <p className="text-slate-500">{selectedLocation.address || `${selectedLocation.lat.toFixed(4)}, ${selectedLocation.lng.toFixed(4)}`}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Complaint markers */}
        {complaints.map((c) => {
          if (!c.location?.lat || !c.location?.lng) return null;
          const color = PRIORITY_COLORS[c.priority] || '#6B7280';
          return (
            <Marker
              key={c._id}
              position={[c.location.lat, c.location.lng]}
              icon={createCustomIcon(color)}
            >
              <Popup maxWidth={260}>
                <div className="p-2 min-w-[200px]">
                  <p className="font-bold text-slate-800 text-sm mb-1">{c.complaintId}</p>
                  <p className="text-slate-700 text-xs mb-2">{c.title}</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: `${color}20`, color }}>{c.priority?.toUpperCase()}</span>
                    <span className="text-xs text-slate-500">{c.category}</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-2"><MapPin size={10} /> {c.location.area}, {c.location.city}</div>
                  {c.supportCount > 1 && <div className="flex items-center gap-1 text-[11px] text-primary-600 font-medium mt-1"><Users size={10} /> {c.supportCount} citizens affected</div>}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default MapView;
