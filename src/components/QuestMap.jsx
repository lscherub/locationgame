import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Icons
const DefaultIcon = L.icon({
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const QuestIcon = L.icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-gold.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

function MapController({ location, radius }) {
    const map = useMap();
    useEffect(() => {
        if (location) {
            let zoom = 16;
            if (radius > 1000) zoom = 14;
            if (radius > 5000) zoom = 12;
            map.flyTo([location.lat, location.lng], zoom, { animate: true });
        }
    }, [location, radius, map]);
    return null;
}

function QuestMarker({ quest, onJoin }) {
    if (!quest.lat || !quest.lng) return null;

    return (
        <Marker position={[quest.lat, quest.lng]} icon={QuestIcon}>
            <Popup>
                <div className="text-center p-2 min-w-[160px]">
                    <strong className="block text-emerald-700 font-bold mb-1 text-sm">{quest.location_type}</strong>
                    <span className="text-xs text-slate-600 block mb-3 leading-tight">{quest.description}</span>

                    <button
                        onClick={() => onJoin(quest.id)}
                        className="w-full bg-slate-900 text-white text-xs font-bold py-2 rounded-lg hover:bg-emerald-600 transition-colors shadow-sm"
                    >
                        Start Quest
                    </button>

                    <div className="mt-2 flex justify-center gap-1">
                        <span className="inline-block bg-slate-100 text-slate-500 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                            {quest.task_type}
                        </span>
                    </div>
                </div>
            </Popup>
        </Marker>
    );
}

export default function QuestMap({ location, quests, searchRadius, onJoin }) {
    if (!location) {
        return <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400">Loading Map...</div>;
    }

    return (
        <div style={{ height: '100vh', width: '100vw', zIndex: 0 }}>
            <MapContainer
                center={[location.lat, location.lng]}
                zoom={15}
                zoomControl={false}
                style={{ height: '100%', width: '100%' }}
            >
                <TileLayer
                    attribution='&copy; OpenStreetMap'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <MapController location={location} radius={searchRadius} />

                {/* User Location */}
                <Marker position={[location.lat, location.lng]}>
                    <Popup>You are here</Popup>
                </Marker>

                {/* Search Radius Visual */}
                <Circle
                    center={[location.lat, location.lng]}
                    radius={searchRadius}
                    pathOptions={{ color: '#059669', fillColor: '#10b981', fillOpacity: 0.05, weight: 1, dashArray: '4' }}
                />

                {/* Quests */}
                {quests.map(q => (
                    <QuestMarker
                        key={q.id}
                        quest={q}
                        onJoin={onJoin}
                    />
                ))}

            </MapContainer>
        </div>
    );
}
