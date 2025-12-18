import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext({});

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        // Check active session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null);
            setLoading(false);
        });

        // Listen for changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
            setLoading(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    const signInAnonymously = async () => {
        setLoading(true);
        setError(null);
        try {
            const { data, error } = await supabase.auth.signInAnonymously();
            if (error) throw error;
            return data;
        } catch (err) {
            console.error('Auth Error:', err);
            // Fallback or specific error messaging
            if (err.message.includes('Anonymous sign-ins are disabled')) {
                setError('Please enable Anonymous Sign-ins in your Supabase Dashboard (Authentication > Providers > Anonymous).');
            } else {
                setError(err.message);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthContext.Provider value={{ user, signInAnonymously, loading, error }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
