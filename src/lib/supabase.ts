import { createClient } from '@supabase/supabase-js'

/**
 * Supabase 클라이언트 (anon, 읽기 전용 RLS).
 * EV-003에서는 셸만 구성하고, 실제 조회는 EV-004 이후 화면에서 사용한다.
 * 환경변수는 .env의 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY 로 주입된다.
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl) {
  console.warn('[supabase] VITE_SUPABASE_URL 가 설정되지 않았습니다.')
}

export const supabase = createClient(
  supabaseUrl ?? '',
  supabaseAnonKey ?? '',
)
