import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Search, Crosshair, Phone, Globe, Menu, X, Satellite, RotateCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Types
interface TrackResult {
  phoneNumber: string;
  location: [number, number];
  accuracy: number;
  timestamp: string;
  carrier: string;
  status: 'scanning' | 'locked' | 'error';
}

export default function App() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  
  const [lng, setLng] = useState(77.2090); // Delhi
  const [lat, setLat] = useState(28.6139);
  const [zoom, setZoom] = useState(2);
  const [pitch, setPitch] = useState(45);
  const [bearing, setBearing] = useState(0);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [trackingResult, setTrackingResult] = useState<TrackResult | null>(null);
  const [mapStyle, setMapStyle] = useState<'satellite' | 'street'>('satellite');

  useEffect(() => {
    if (!mapContainer.current) return;

    // Use MapLibre GL JS (Open Source)
    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: mapStyle === 'satellite' 
        ? {
            version: 8,
            sources: {
              'esri-satellite': {
                type: 'raster',
                tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
                tileSize: 256,
                attribution: 'Esri, DigitalGlobe, GeoEye, Earthstar Geographics'
              }
            },
            layers: [
              {
                id: 'esri-satellite-layer',
                type: 'raster',
                source: 'esri-satellite',
                minzoom: 0,
                maxzoom: 22
              }
            ]
          }
        : 'https://demotiles.maplibre.org/style.json', // Free Demo Tiles
      center: [lng, lat],
      zoom: zoom,
      pitch: pitch,
      bearing: bearing,
    });

    // Add navigation controls
    map.current.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-left');

    map.current.on('move', () => {
      if (!map.current) return;
      setLng(Number(map.current.getCenter().lng.toFixed(4)));
      setLat(Number(map.current.getCenter().lat.toFixed(4)));
      setZoom(Number(map.current.getZoom().toFixed(2)));
      setPitch(Number(map.current.getPitch().toFixed(2)));
      setBearing(Number(map.current.getBearing().toFixed(2)));
    });

    return () => map.current?.remove();
  }, [mapStyle]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery) return;

    try {
      // Use OSM Nominatim for free geocoding
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`
      );
      const data = await response.json();
      if (data && data.length > 0) {
        const targetLon = data[0].lon;
        const targetLat = data[0].lat;
        map.current?.flyTo({
          center: [parseFloat(targetLon), parseFloat(targetLat)],
          zoom: 15,
          duration: 3000,
          essential: true
        });
      }
    } catch (error) {
      console.error('Search failed:', error);
    }
  };

  const startTracking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingNumber) return;

    setTrackingResult({
      phoneNumber: trackingNumber,
      location: [lng, lat],
      accuracy: 0,
      timestamp: new Date().toISOString(),
      carrier: 'Detecting GSM-HD SATELLITE LINK...',
      status: 'scanning'
    });

    // Simulate multi-step scanning
    setTimeout(() => {
      setTrackingResult(prev => prev ? { ...prev, carrier: 'Carrier: Global Telecom [ENCRYPTED]' } : null);
    }, 1500);

    setTimeout(() => {
      const randomOffset = () => (Math.random() - 0.5) * 0.01;
      const targetLng = lng + randomOffset();
      const targetLat = lat + randomOffset();

      setTrackingResult(prev => prev ? {
        ...prev,
        location: [targetLng, targetLat],
        accuracy: 99.8,
        status: 'locked'
      } : null);

      if (map.current) {
        map.current.flyTo({
          center: [targetLng, targetLat],
          zoom: 18, 
          pitch: 65,
          duration: 4000
        });

        if (marker.current) marker.current.remove();
        
        marker.current = new maplibregl.Marker({ color: '#ef4444' })
          .setLngLat([targetLng, targetLat])
          .addTo(map.current);
      }
    }, 3500);
  };

  return (
    <div className="flex flex-col h-screen bg-[#020617] text-slate-100 font-sans overflow-hidden relative select-none">
      {/* Background Layer: Atmospheric Backdrop */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#1e293b_0%,_#020617_100%)] pointer-events-none z-0">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#38bdf8 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
      </div>

      {/* Map Layer */}
      <div className="absolute inset-0 z-10">
        <div ref={mapContainer} className="absolute inset-0" />
      </div>

      {/* Top HUD: Global Search */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-40 w-full max-w-2xl px-6">
        <form onSubmit={handleSearch} className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-full flex items-center p-1 shadow-2xl transition-all focus-within:border-sky-500/50">
          <div className="pl-4 pr-3">
            <Search className="w-5 h-5 text-sky-400" />
          </div>
          <input
            type="text"
            placeholder="Enter location, address, or landmark..."
            className="bg-transparent border-none focus:ring-0 text-sm w-full py-2 placeholder-slate-500 text-white"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <div className="pr-2">
            <button type="submit" className="bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold px-6 py-2 rounded-full transition-all active:scale-95 shadow-[0_0_15px_rgba(14,165,233,0.3)]">
              SEARCH
            </button>
          </div>
        </form>
      </div>

      {/* Sidebar Toolrail (Left) */}
      <div className="absolute left-6 top-24 bottom-24 z-40 w-16 flex flex-col gap-4">
        <div className="flex-1 bg-slate-900/60 backdrop-blur-md border border-white/10 rounded-2xl flex flex-col items-center py-6 gap-6 shadow-xl">
          <div className="p-2 bg-sky-500/10 rounded-xl mb-2">
            <Globe className="w-6 h-6 text-sky-400" />
          </div>
          <div className="w-8 h-[1px] bg-white/10"></div>
          
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className={`p-2 transition-colors ${isSidebarOpen ? 'text-sky-400' : 'text-slate-400 hover:text-white'}`}
          >
            <Menu className="w-6 h-6" />
          </button>

          <button className="p-2 text-slate-400 hover:text-white" title="3D View">
            <RotateCw className="w-6 h-6" onClick={() => {
              if (map.current) {
                const b = map.current.getBearing();
                map.current.easeTo({ bearing: b + 45, duration: 500 });
              }
            }} />
          </button>

          <div className="mt-auto flex flex-col gap-3">
             <button 
              onClick={() => map.current?.zoomIn()}
              className="w-10 h-10 flex items-center justify-center bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 text-xl font-light transition-all"
            >+</button>
             <button 
              onClick={() => map.current?.zoomOut()}
              className="w-10 h-10 flex items-center justify-center bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 text-xl font-light transition-all"
            >-</button>
          </div>
        </div>
      </div>

      {/* Tracker Panel (Right-aligned drawer) */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="absolute right-6 top-24 z-40 w-80 space-y-4"
          >
            <div className="bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl shadow-sky-500/10">
              <div className="p-5 border-b border-white/10 flex justify-between items-center bg-white/5">
                <h2 className="text-[10px] font-bold tracking-[0.2em] text-sky-400 uppercase">Entity Tracker</h2>
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]"></span>
              </div>
              
              <div className="p-5 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] text-slate-500 uppercase tracking-tighter ml-1">Target Identity</label>
                  <form onSubmit={startTracking} className="relative">
                    <input 
                      type="tel" 
                      placeholder="+91 Mobile Number"
                      className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-sm focus:border-sky-500 outline-none text-white transition-all"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                    />
                    <button type="submit" className="absolute right-2 top-1.5 bg-sky-600/20 text-sky-400 p-1.5 rounded-lg hover:bg-sky-600/40 transition-colors">
                      <Crosshair className="w-4 h-4" />
                    </button>
                  </form>
                </div>

                {trackingResult && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white/5 rounded-2xl p-4 space-y-4 border border-white/5"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="text-[9px] text-slate-500 uppercase font-bold text-[8px] tracking-widest">Status</div>
                        <div className={`text-xs font-medium uppercase ${trackingResult.status === 'locked' ? 'text-emerald-400' : 'text-sky-400'}`}>
                          {trackingResult.status === 'locked' ? 'Active Tracking' : 'Initializing...'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[9px] text-slate-500 uppercase font-bold tracking-widest">Confidence</div>
                        <div className="text-xs font-mono">{trackingResult.accuracy}%</div>
                      </div>
                    </div>
                    <div className="h-[1px] bg-white/10"></div>
                    <div>
                      <div className="text-[9px] text-slate-500 uppercase font-bold tracking-widest">Target Path</div>
                      <div className="text-[10px] text-slate-300 mt-1 leading-relaxed">{trackingResult.carrier}</div>
                      <div className="text-[10px] font-mono text-sky-500 mt-2 flex gap-2">
                        <span>{lat.toFixed(4)}° N</span>
                        <span>{lng.toFixed(4)}° E</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                <button 
                  onClick={() => setMapStyle(mapStyle === 'satellite' ? 'street' : 'satellite')}
                  className="w-full py-3 bg-sky-500 hover:bg-sky-400 text-slate-900 font-bold rounded-xl text-xs tracking-widest transition-transform active:scale-95 shadow-[0_0_20px_rgba(14,165,233,0.3)] flex items-center justify-center gap-2"
                >
                  <Satellite className="w-4 h-4" />
                  TOGGLE HD SATELLITE
                </button>
              </div>
            </div>

            {/* System Metrics */}
            <div className="bg-slate-900/60 backdrop-blur-md border border-white/10 rounded-2xl p-4 grid grid-cols-2 gap-4 shadow-xl">
              <div>
                <div className="text-[8px] text-slate-500 uppercase font-bold tracking-widest mb-1">Source</div>
                <div className="text-[10px] font-semibold text-sky-200">Aura-Sat HD</div>
              </div>
              <div>
                <div className="text-[8px] text-slate-500 uppercase font-bold tracking-widest mb-1">Latency</div>
                <div className="text-[10px] font-semibold text-emerald-400">14ms</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Info Rail */}
      <div className="absolute bottom-0 left-0 right-0 h-10 bg-slate-900/80 backdrop-blur-lg border-t border-white/10 px-6 flex items-center justify-between text-[10px] text-slate-500 font-mono tracking-[0.2em] z-40">
        <div className="flex gap-10 uppercase">
          <span className="flex items-center gap-2"><span className="text-sky-500/50">ALT:</span> {(zoom * 105).toFixed(0)}m</span>
          <span className="flex items-center gap-2"><span className="text-sky-500/50">LAT:</span> {lat.toFixed(6)}</span>
          <span className="flex items-center gap-2"><span className="text-sky-500/50">LNG:</span> {lng.toFixed(6)}</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]"></span>
            <span>HD LIVE STREAM ENABLED</span>
          </div>
          <span className="text-slate-600 border-l border-white/5 pl-4 ml-4">© 2026 GLOBESCOPE CORE</span>
        </div>
      </div>

      {/* Vignette Overlay */}
      <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_150px_rgba(0,0,0,0.8)] z-30"></div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(56, 189, 248, 0.1); border-radius: 10px; }
        .maplibregl-ctrl-bottom-left { display: none !important; }
        .maplibregl-canvas { outline: none !important; }
      `}</style>
    </div>
  );
}
