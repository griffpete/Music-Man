import { localStore } from './localStore'
import { createSupabaseStore } from './supabaseStore'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const store = url && anonKey ? createSupabaseStore(url, anonKey) : localStore
