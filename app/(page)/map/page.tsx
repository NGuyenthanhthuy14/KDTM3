'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';

const MAP_CENTER: [number, number] = [105.8208, 21.0239];

export default function HomePage() {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [points, setPoints] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [filteredPoints, setFilteredPoints] = useState<any[]>([]);
  const [filters, setFilters] = useState({ name: '', address: '', price: '' });
  const [pendingFilters, setPendingFilters] = useState({ name: '', address: '', price: '' });

  // 🔹 Lấy dữ liệu từ API
  useEffect(() => {
    fetch('https://glorytran.app.n8n.cloud/webhook/locafinder')
      .then((res) => res.json())
      .then((data) => {
        const arr = Array.isArray(data) ? data : data.data || [];
        setPoints(arr);
        setFilteredPoints(arr);
      })
      .catch((e) => {
        console.error('API error', e);
        setPoints([]);
        setFilteredPoints([]);
      });
  }, []);

  // 🔹 Lọc dữ liệu
  const filterPoints = useCallback(() => {
    const filtered = points.filter((p) => {
      const matchName = p.name?.toLowerCase().includes(filters.name.toLowerCase());
      const matchAddress = p.address?.toLowerCase().includes(filters.address.toLowerCase());
      const matchPrice =
        filters.price === '' || (Number(p.price) && Number(p.price) <= Number(filters.price));
      return matchName && matchAddress && matchPrice;
    });
    setFilteredPoints(filtered);
  }, [filters, points]);

  useEffect(() => {
    filterPoints();
  }, [filters, points, filterPoints]);

  // 🔹 Render Map & Marker
  useEffect(() => {
    if (!mapContainer.current) return;

    if (!mapRef.current) {
      mapRef.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/dark-v10',
        center: MAP_CENTER,
        zoom: 12,
      });

      mapRef.current.once('load', () => {
        mapRef.current!.flyTo({ center: MAP_CENTER, zoom: 13, speed: 1.2 });
      });
    }

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    filteredPoints.forEach((p) => {
      if (!p.lat || !p.lng) return;

      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div class="text-sm">
          <b>${p.name || ''}</b><br/>
          ${p.address || ''}<br/>
          ${p.desc || ''}<br/>
          💰 Giá: ${p.price} triệu
        </div>
      `);

      const marker = new mapboxgl.Marker({ color: '#f43f5e' })
        .setLngLat([p.lng, p.lat])
        .setPopup(popup)
        .addTo(mapRef.current!);

      markersRef.current.push(marker);
    });
  }, [filteredPoints]);

  return (
    <div className="flex flex-col items-center bg-gradient-to-b  to-black min-h-screen text-white p-6">
      {/* Map */}
      <div
        ref={mapContainer}
        className="w-full flex-1 rounded-xl shadow-2xl border-4 border-blue-800"
        style={{ minHeight: '70vh' }}
      />
    </div>
  );
}
