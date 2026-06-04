-- =========================================================================
-- EV-012 보강 : 아이디(username) 분리 + 전화 제거 + 아이디 찾기 RPC
-- kpop-hub 방식(아이디·이메일 분리). 로그인 ID=username.
-- =========================================================================

-- 1. 전화번호 제거(미수집), 아이디(username) 추가
ALTER TABLE public.profiles DROP COLUMN IF EXISTS phone;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username varchar UNIQUE;

-- 2. 가입 시 username·name도 메타데이터에서 저장
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, username, name)
    VALUES (
        NEW.id,
        NEW.email,
        NEW.raw_user_meta_data->>'username',
        NEW.raw_user_meta_data->>'name'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;

-- 3. 아이디 찾기: 이메일 → 마스킹된 아이디 (이메일 발송 없이 표시)
--    enumeration 완화: 결과는 항상 마스킹, 미가입은 NULL.
CREATE OR REPLACE FUNCTION public.find_username_by_email(p_email text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    v_username text;
BEGIN
    SELECT username INTO v_username
    FROM public.profiles
    WHERE email = lower(trim(p_email))
    LIMIT 1;

    IF v_username IS NULL OR length(v_username) = 0 THEN
        RETURN NULL;
    END IF;

    -- 앞 3자 노출 + 나머지 마스킹 (3자 미만이면 1자만)
    IF length(v_username) <= 3 THEN
        RETURN left(v_username, 1) || '***';
    END IF;
    RETURN left(v_username, 3) || repeat('*', greatest(length(v_username) - 3, 1));
END;
$$;
-- 아이디 찾기는 비로그인(anon)도 호출해야 하므로 EXECUTE 허용 (반환은 마스킹뿐)
GRANT EXECUTE ON FUNCTION public.find_username_by_email(text) TO anon, authenticated;
