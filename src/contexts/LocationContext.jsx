import React, { createContext, useContext, useState, useEffect } from 'react';

const LocationContext = createContext({});

export function LocationProvider({ children }) {
    const [location, setLocation] = useState(null); // { lat, lng }
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    const requestLocation = () => {
        setLoading(true);
        setError(null);

        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser');
            setLoading(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setLocation({
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                    accuracy: position.coords.accuracy
                });
                setLoading(false);
            },
            (err) => {
                console.error('Location Error:', err);
                setError('Unable to retrieve your location. Please check browser permissions.');
                setLoading(false);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    };

    // Optional: Watch position if we want continuous updates, but battery drain might be concerned.
    // For this "Check in" loops, manual or one-time fetch is often safer for "calm" apps.
    // But let's add a watcher for the map view.
    useEffect(() => {
        // Only auto-start if we decide to. For now, let's wait for user Interaction or "Enter App".
        // Actually, UX rule: "Open app -> sees quests". So we need it immediately.
        requestLocation();
    }, []);

    return (
        <LocationContext.Provider value={{ location, error, loading, requestLocation }}>
            {children}
        </LocationContext.Provider>
    );
}

export const useLocation = () => useContext(LocationContext);
