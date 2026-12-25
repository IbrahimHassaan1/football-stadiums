import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Stadium } from '../../../shared/src/types/stadium';

export default function StadiumMap({ stadium }: { stadium: Stadium }) {
  if (!stadium.lat || !stadium.lng) return null;
  const position: [number, number] = [stadium.lat, stadium.lng];

  return (
    <MapContainer
      center={position}
      zoom={13}
      style={{ height: '300px', width: '100%' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={position}>
        <Popup>{stadium.name}</Popup>
      </Marker>
    </MapContainer>
  );
}
