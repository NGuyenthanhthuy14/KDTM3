'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';

const MAP_CENTER: [number, number] = [105.8208, 21.0239];

export default function Filter() {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const [points, setPoints] = useState<any[]>([]);
  const [filteredPoints, setFilteredPoints] = useState<any[]>([]);
  const [filters, setFilters] = useState({ name: '', address: '', price: '' });
  const [pendingFilters, setPendingFilters] = useState({ name: '', address: '', price: '' });

  // 🔹 Lấy dữ liệu từ API
  useEffect(() => {
    fetch('https://glorytran.app.n8n.cloud/webhook-test/filter')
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
    <div className="flex flex-col items-center bg-gradient-to-b to-black min-h-screen text-white p-6">
      <h2 className="text-2xl md:text-3xl font-bold mb-6 text-center text-blue-400">
        🔍 Bộ lọc tìm kiếm mặt bằng
      </h2>

      {/* Filter */}
      <div className="flex flex-wrap justify-center gap-4 mb-6">
        <input
          type="text"
          placeholder="Tìm theo tên..."
          className="px-4 py-2 rounded-lg text-black shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          value={pendingFilters.name}
          onChange={(e) => setPendingFilters({ ...pendingFilters, name: e.target.value })}
        />
        <input
          type="text"
          placeholder="Tìm theo địa chỉ..."
          className="px-4 py-2 rounded-lg text-black shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          value={pendingFilters.address}
          onChange={(e) => setPendingFilters({ ...pendingFilters, address: e.target.value })}
        />
        <input
          type="number"
          placeholder="Giá tối đa (triệu)..."
          className="px-4 py-2 rounded-lg text-black shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          value={pendingFilters.price}
          onChange={(e) => setPendingFilters({ ...pendingFilters, price: e.target.value })}
        />
        <button
          onClick={() => setFilters(pendingFilters)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-semibold shadow-md transition"
        >
          Tìm kiếm
        </button>
      </div>

      {/* Map */}
      <div
        ref={mapContainer}
        className="w-full flex-1 rounded-xl shadow-2xl border-4 border-blue-800"
        style={{ minHeight: '70vh' }}
      />
    </div>
  );
}
