import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { findNearbyPOIs, generateQuestFromPOI } from '../lib/osm';

export function useQuests(user, location, radius = 500) {
    const [quests, setQuests] = useState([]);
    const [activeQuest, setActiveQuest] = useState(null);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);

    const getDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371e3;
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ1) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    };

    const fetchQuests = useCallback(async () => {
        if (!location || !user) return;
        setLoading(true);

        try {
            // 1. Fetch Active Quest using NEW RPC (Fixes 0,0 issue)
            const { data: activeData, error: activeError } = await supabase.rpc('get_my_active_quest');

            if (activeData && activeData.length > 0) {
                const q = activeData[0];
                const hydrated = {
                    id: q.quest_id,
                    ...q, // contains lat, lng, task_type etc directly
                    distance: getDistance(location.lat, location.lng, q.lat, q.lng)
                };

                setActiveQuest(hydrated);
                setQuests([hydrated]);
                setLoading(false);
                return;
            } else {
                setActiveQuest(null);
            }

            // 2. No Active Quest -> Fetch Nearby
            const { data: existingQuests, error } = await supabase.rpc('get_nearby_quests', {
                user_lat: location.lat,
                user_lng: location.lng,
                search_radius_m: radius
            });

            if (error) throw error;

            let processedQuests = (existingQuests || []).map(q => ({
                ...q,
                distance: getDistance(location.lat, location.lng, q.lat, q.lng)
            }));

            // 3. Generation Logic
            const desiredCount = radius > 1000 ? 5 : 3;
            if (processedQuests.length < desiredCount && radius < 10000) {
                await generateNewQuests(location, radius, processedQuests, desiredCount);
                const { data: refetched } = await supabase.rpc('get_nearby_quests', {
                    user_lat: location.lat,
                    user_lng: location.lng,
                    search_radius_m: radius
                });
                processedQuests = (refetched || []).map(q => ({
                    ...q,
                    distance: getDistance(location.lat, location.lng, q.lat, q.lng)
                }));
            }

            setQuests(processedQuests.sort((a, b) => a.distance - b.distance));

        } catch (err) {
            console.error('Quest Error:', err);
        } finally {
            setLoading(false);
        }

    }, [user, location, radius]);

    const generateNewQuests = async (loc, searchRadius, existing, limit) => {
        // ... same generation logic ...
        const pois = await findNearbyPOIs(loc.lat, loc.lng, searchRadius);
        const newQuestsToInsert = [];
        const minDistance = 50;

        for (const poi of pois) {
            if (newQuestsToInsert.length + existing.length >= limit) break;
            const tooCloseToExisting = existing.some(ex => getDistance(ex.lat, ex.lng, poi.lat, poi.lng) < minDistance);
            if (!tooCloseToExisting) {
                newQuestsToInsert.push({ ...generateQuestFromPOI(poi, loc.lat, loc.lng), lat: poi.lat, lng: poi.lng });
            }
        }
        if (newQuestsToInsert.length === 0 && existing.length === 0) {
            newQuestsToInsert.push({
                location: `POINT(${loc.lng} ${loc.lat})`, task_type: 'wildcard', description: 'Find something unique here',
                radius_m: 100, location_type: 'Mystery Coordinate', lat: loc.lat, lng: loc.lng
            });
        }
        if (newQuestsToInsert.length > 0) {
            const dbInserts = newQuestsToInsert.map(q => ({
                location: q.location, task_type: q.task_type, description: q.description, radius_m: q.radius_m, location_type: q.location_type
            }));
            await supabase.from('quests').insert(dbInserts);
        }
    };

    const joinQuest = async (questId) => {
        const { data, error } = await supabase.rpc('join_quest', { quest_id_input: questId });
        if (error) { alert("Error: " + error.message); return false; }
        if (!data.success) { alert(data.message); return false; }
        fetchQuests(); // Refresh
        return true;
    };

    const completeQuest = async (file) => {
        if (!activeQuest) return;
        setUploading(true);
        try {
            // 1. Upload to Storage
            const fileName = `${user.id}/${activeQuest.id}_${Date.now()}.jpg`;
            const { error: uploadError } = await supabase.storage
                .from('quest-photos')
                .upload(fileName, file);

            if (uploadError) throw uploadError;

            // 2. Get Public URL
            const { data: { publicUrl } } = supabase.storage
                .from('quest-photos')
                .getPublicUrl(fileName);

            // 3. Complete
            const { data, error: rpcError } = await supabase.rpc('complete_quest', {
                quest_id_input: activeQuest.id,
                photo_url_input: publicUrl
            });

            if (rpcError) throw rpcError;
            if (!data.success) throw new Error(data.message);

            alert("Quest Completed! Great shot.");
            fetchQuests();

        } catch (err) {
            console.error("Upload failed", err);
            alert('Upload failed: ' + err.message);
        } finally {
            setUploading(false);
        }
    };

    useEffect(() => {
        if (location && user) {
            fetchQuests();
        }
    }, [location, user, radius, fetchQuests]);

    return { quests, loading, activeQuest, joinQuest, completeQuest, uploading, refresh: fetchQuests };
}
