-- ==============================================================================
-- VULQ — Production PostgreSQL + PostGIS + Realtime + Storage Schema
-- Run via: supabase db push   OR   psql "$DATABASE_URL" -f migrations.sql
-- ==============================================================================

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. PROFILES (Linked 1:1 with Supabase Auth auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  language TEXT NOT NULL DEFAULT 'tr',
  phone TEXT UNIQUE,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  avatar_id TEXT NOT NULL DEFAULT 'av-amber',
  custom_avatar_url TEXT,
  bike_id TEXT NOT NULL DEFAULT 'yamaha-mt09',
  bike_year INT NOT NULL DEFAULT 2024,
  total_km INT NOT NULL DEFAULT 0 CHECK (total_km >= 0),
  level INT NOT NULL DEFAULT 1 CHECK (level >= 1),
  rank_title TEXT NOT NULL DEFAULT 'Çaylak Sürücü',
  xp_current INT NOT NULL DEFAULT 0 CHECK (xp_current >= 0),
  xp_next_level INT NOT NULL DEFAULT 500 CHECK (xp_next_level > 0),
  star_rating NUMERIC(3, 2) NOT NULL DEFAULT 5.00 CHECK (star_rating >= 1 AND star_rating <= 5),
  leaderboard_points INT NOT NULL DEFAULT 0 CHECK (leaderboard_points >= 0),
  is_pro BOOLEAN NOT NULL DEFAULT FALSE,
  pro_plan TEXT NOT NULL DEFAULT 'monthly' CHECK (pro_plan IN ('monthly', 'yearly', 'team')),
  owned_theme_ids TEXT[] NOT NULL DEFAULT ARRAY['theme-carbon'],
  active_theme_id TEXT NOT NULL DEFAULT 'theme-carbon',
  owned_badge_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  active_badge_id TEXT,
  friend_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  pending_friend_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  route_buddy_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  privacy_settings JSONB NOT NULL DEFAULT '{"showFriendsList":true,"allowGroupAlbumTagging":true,"friendsOnlyMessages":false}'::JSONB,
  downloaded_offline_route_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  claimed_offer_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  push_token TEXT,
  push_platform TEXT CHECK (push_platform IN ('ios', 'android', 'web')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_bike_id ON public.profiles(bike_id);
CREATE INDEX IF NOT EXISTS idx_profiles_leaderboard ON public.profiles(leaderboard_points DESC);

-- 3. ROUTES (PostGIS LineString Geography + Strict Creator Edit Lock)
CREATE TABLE IF NOT EXISTS public.routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  creator_username TEXT NOT NULL,
  title TEXT NOT NULL,
  region TEXT NOT NULL,
  start_point TEXT NOT NULL,
  meeting_point TEXT NOT NULL,
  date_time TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Virajlı', 'Manzara', 'Otoyol', 'Off-road')),
  distance_km NUMERIC(7, 2) NOT NULL CHECK (distance_km > 0),
  estimated_minutes INT NOT NULL CHECK (estimated_minutes > 0),
  is_hidden_route BOOLEAN NOT NULL DEFAULT FALSE,
  is_venue_sponsored_route BOOLEAN NOT NULL DEFAULT FALSE,
  sponsor_venue_name TEXT,
  description TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT NOT NULL DEFAULT '',
  route_geom GEOGRAPHY(LineString, 4326) NOT NULL,
  waypoints JSONB NOT NULL DEFAULT '[]'::JSONB,
  stops JSONB NOT NULL DEFAULT '[]'::JSONB,
  scanned_venue_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_routes_geom ON public.routes USING GIST(route_geom);
CREATE INDEX IF NOT EXISTS idx_routes_creator ON public.routes(creator_id);

-- 4. ROUTE PARTICIPANTS
CREATE TABLE IF NOT EXISTS public.route_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID NOT NULL REFERENCES public.routes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'joined' CHECK (status IN ('joined', 'completed', 'cancelled')),
  anti_cheat_verified BOOLEAN NOT NULL DEFAULT FALSE,
  checkpoints_passed INT NOT NULL DEFAULT 0,
  covered_km NUMERIC(7, 2) NOT NULL DEFAULT 0,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE(route_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_route_participants_route ON public.route_participants(route_id);
CREATE INDEX IF NOT EXISTS idx_route_participants_user ON public.route_participants(user_id);

-- 5. MERCHANTS & SMART STOREFRONTS (PostGIS Point + Auto Showcase Quota: 1000 TL = 3 products)
CREATE TABLE IF NOT EXISTS public.merchants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Motorcu Mağazası'
    CHECK (category IN ('Kafe', 'Restoran', 'Kahvaltıcı', 'Motorcu Mağazası')),
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  logo_initials TEXT NOT NULL DEFAULT 'VQ',
  logo_url TEXT,
  tax_number TEXT,
  verified_business BOOLEAN NOT NULL DEFAULT FALSE,
  is_vulq_member BOOLEAN NOT NULL DEFAULT TRUE,
  google_phone TEXT,
  push_token TEXT,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  total_gift_contribution_tl INT NOT NULL DEFAULT 0 CHECK (total_gift_contribution_tl >= 0),
  escrow_balance_tl INT NOT NULL DEFAULT 0 CHECK (escrow_balance_tl >= 0),
  showcase_quota INT GENERATED ALWAYS AS ((total_gift_contribution_tl / 1000) * 3) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_merchants_location ON public.merchants USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_merchants_owner ON public.merchants(owner_id);

-- 6. MERCHANT SHOWCASE PRODUCTS
CREATE TABLE IF NOT EXISTS public.merchant_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Ekipman',
  price_tl INT NOT NULL CHECK (price_tl > 0),
  stock_status TEXT NOT NULL DEFAULT 'Stokta Var'
    CHECK (stock_status IN ('Stokta Var', 'Son 3 Adet', 'Tükendi')),
  image_url TEXT NOT NULL DEFAULT '',
  directions_query TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_merchant_products_merchant ON public.merchant_products(merchant_id);

-- Enforce dynamic showcase quota (every 1000 TL = 3 products) at DB level
CREATE OR REPLACE FUNCTION public.enforce_merchant_showcase_quota()
RETURNS TRIGGER AS $$
DECLARE
  v_quota INT;
  v_count INT;
BEGIN
  SELECT showcase_quota INTO v_quota FROM public.merchants WHERE id = NEW.merchant_id;
  SELECT COUNT(*) INTO v_count FROM public.merchant_products WHERE merchant_id = NEW.merchant_id;
  IF v_count >= COALESCE(v_quota, 0) THEN
    RAISE EXCEPTION 'Vitrin kredisi yetersiz: Her 1.000 TL hediye katkısı 3 vitrin ürünü kazandırır (Mevcut hak: %).', COALESCE(v_quota, 0);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_enforce_showcase_quota ON public.merchant_products;
CREATE TRIGGER trg_enforce_showcase_quota
  BEFORE INSERT ON public.merchant_products
  FOR EACH ROW EXECUTE FUNCTION public.enforce_merchant_showcase_quota();

-- 7. FLASH COUPONS (2 km Corridor Instant Deals + QR Redemption)
CREATE TABLE IF NOT EXISTS public.flash_coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID NOT NULL REFERENCES public.routes(id) ON DELETE CASCADE,
  merchant_id UUID REFERENCES public.merchants(id) ON DELETE SET NULL,
  venue_name TEXT NOT NULL,
  offer_text TEXT NOT NULL,
  valid_time_window TEXT NOT NULL DEFAULT '09:00 - 15:00',
  total_quota INT NOT NULL CHECK (total_quota > 0),
  remaining_quota INT NOT NULL CHECK (remaining_quota >= 0),
  coupon_code TEXT UNIQUE NOT NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flash_coupons_route ON public.flash_coupons(route_id);
CREATE INDEX IF NOT EXISTS idx_flash_coupons_location ON public.flash_coupons USING GIST(location);

CREATE TABLE IF NOT EXISTS public.flash_coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID NOT NULL REFERENCES public.flash_coupons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(coupon_id, user_id)
);

-- 8. STOP ADDITION REQUESTS (Strict Route Creator Approval)
CREATE TABLE IF NOT EXISTS public.stop_addition_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID NOT NULL REFERENCES public.routes(id) ON DELETE CASCADE,
  merchant_id UUID REFERENCES public.merchants(id) ON DELETE SET NULL,
  venue_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Kafe', 'Manzara Noktası', 'Kahvaltıcı', 'Mola & Yakıt')),
  note TEXT NOT NULL DEFAULT '',
  rider_perk TEXT NOT NULL DEFAULT '',
  location GEOGRAPHY(Point, 4326) NOT NULL,
  requested_by_store TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stop_requests_route ON public.stop_addition_requests(route_id);

-- 9. BADGES & USER BADGES (Sponsored Reward Quotas + QR Vouchers)
CREATE TABLE IF NOT EXISTS public.badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL DEFAULT 'sponsored' CHECK (kind IN ('achievement', 'sponsored')),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  route_id UUID REFERENCES public.routes(id) ON DELETE SET NULL,
  route_label TEXT NOT NULL DEFAULT '',
  merchant_id UUID REFERENCES public.merchants(id) ON DELETE SET NULL,
  sponsor_name TEXT,
  sponsor_logo_initials TEXT,
  sponsor_logo_url TEXT,
  reward_title TEXT,
  reward_category TEXT,
  estimated_value_tl INT DEFAULT 0 CHECK (estimated_value_tl >= 0),
  ai_tier TEXT CHECK (ai_tier IN ('Bronz', 'Altın', 'Elit')),
  prestige_requirement TEXT CHECK (
    prestige_requirement IN ('single_route', 'night_5_routes', 'convoy_leader_20', 'master_20_routes')
  ),
  payment_method TEXT CHECK (payment_method IN ('corporate_card', 'escrow_pool')),
  total_quota INT NOT NULL DEFAULT 0 CHECK (total_quota >= 0),
  remaining_quota INT NOT NULL DEFAULT 0 CHECK (remaining_quota >= 0),
  package_tier TEXT,
  emblem TEXT NOT NULL DEFAULT 'curves',
  expires_at TEXT NOT NULL DEFAULT '31 Aralık 2026',
  code_prefix TEXT NOT NULL DEFAULT 'VULQ',
  xp_reward INT NOT NULL DEFAULT 350,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Server-side enforcement: Bronze gifts (<5000 TL) cannot bind to high-prestige badges
  CONSTRAINT chk_ai_prestige_tier CHECK (
    NOT (
      ai_tier = 'Bronz'
      AND prestige_requirement IN ('convoy_leader_20', 'master_20_routes')
    )
  )
);

CREATE TABLE IF NOT EXISTS public.user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_id UUID NOT NULL REFERENCES public.badges(id) ON DELETE CASCADE,
  coupon_code TEXT UNIQUE NOT NULL,
  won_rank INT NOT NULL DEFAULT 1,
  redeemed BOOLEAN NOT NULL DEFAULT FALSE,
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, badge_id)
);

CREATE INDEX IF NOT EXISTS idx_user_badges_user ON public.user_badges(user_id);

-- 10. WHATSAPP-STYLE REALTIME CHAT ROOMS & MESSAGES
CREATE TABLE IF NOT EXISTS public.chat_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('group', 'direct')),
  route_id UUID REFERENCES public.routes(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  avatar_id TEXT NOT NULL DEFAULT 'av-amber',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.chat_room_members (
  room_id UUID NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (room_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL,
  body TEXT NOT NULL,
  location_pin JSONB,
  delivered_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  read_by UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_room_created ON public.messages(room_id, created_at ASC);

-- 11. SOCIAL FEED POSTS, COMMENTS & CORRIDOR OUTREACH LOGS
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  route_id UUID REFERENCES public.routes(id) ON DELETE SET NULL,
  location TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  likes_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.post_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_username TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.corridor_outreach_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID NOT NULL REFERENCES public.routes(id) ON DELETE CASCADE,
  merchant_id UUID REFERENCES public.merchants(id) ON DELETE SET NULL,
  venue_name TEXT NOT NULL,
  distance_km NUMERIC(5, 2) NOT NULL,
  outreach_channel TEXT NOT NULL CHECK (outreach_channel IN ('in_app_push', 'ai_whatsapp_sms')),
  outreach_message TEXT NOT NULL,
  delivery_status TEXT NOT NULL DEFAULT 'sent',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- POSTGIS SPATIAL RPCs & ATOMIC TRANSACTION FUNCTIONS
-- ==============================================================================

-- A. Find all merchants/cafes/venues within 2 km of a route LineString using PostGIS ST_DWithin
CREATE OR REPLACE FUNCTION public.find_corridor_merchants(
  p_route_id UUID,
  p_radius_meters INT DEFAULT 2000
)
RETURNS TABLE (
  merchant_id UUID,
  name TEXT,
  category TEXT,
  distance_km NUMERIC,
  is_vulq_member BOOLEAN,
  google_phone TEXT,
  push_token TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    m.id AS merchant_id,
    m.name,
    m.category,
    ROUND((ST_Distance(m.location, r.route_geom) / 1000.0)::NUMERIC, 2) AS distance_km,
    m.is_vulq_member,
    m.google_phone,
    m.push_token
  FROM public.merchants m
  JOIN public.routes r ON r.id = p_route_id
  WHERE ST_DWithin(m.location, r.route_geom, p_radius_meters)
  ORDER BY distance_km ASC
  LIMIT 25;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- B. Atomically claim a sponsored badge reward and decrement quota safely
CREATE OR REPLACE FUNCTION public.claim_sponsored_badge(p_badge_id UUID)
RETURNS TABLE (
  voucher_id UUID,
  coupon_code TEXT,
  won_rank INT,
  remaining_quota INT
) AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_badge RECORD;
  v_rank INT;
  v_code TEXT;
  v_voucher_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_badge FROM public.badges WHERE id = p_badge_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Badge not found';
  END IF;

  IF v_badge.remaining_quota <= 0 THEN
    RAISE EXCEPTION 'Quota full';
  END IF;

  v_rank := (v_badge.total_quota - v_badge.remaining_quota) + 1;
  v_code := 'VULQ-' || UPPER(COALESCE(v_badge.code_prefix, 'RWD')) || '-' || LPAD((FLOOR(RANDOM() * 899) + 100)::TEXT, 3, '0');

  UPDATE public.badges
    SET remaining_quota = remaining_quota - 1
    WHERE id = p_badge_id;

  INSERT INTO public.user_badges (user_id, badge_id, coupon_code, won_rank)
  VALUES (v_user_id, p_badge_id, v_code, v_rank)
  RETURNING id INTO v_voucher_id;

  UPDATE public.profiles
    SET xp_current = xp_current + v_badge.xp_reward,
        leaderboard_points = leaderboard_points + 250,
        updated_at = NOW()
    WHERE id = v_user_id;

  RETURN QUERY SELECT v_voucher_id, v_code, v_rank, (v_badge.remaining_quota - 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- C. Atomically redeem a Flash Coupon via native QR scanner
CREATE OR REPLACE FUNCTION public.redeem_flash_coupon_qr(p_coupon_code TEXT)
RETURNS TABLE (
  coupon_id UUID,
  venue_name TEXT,
  offer_text TEXT,
  remaining_quota INT
) AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_coupon RECORD;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_coupon
  FROM public.flash_coupons
  WHERE UPPER(coupon_code) = UPPER(TRIM(p_coupon_code))
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Geçersiz QR kupon kodu.';
  END IF;

  IF v_coupon.remaining_quota <= 0 THEN
    RAISE EXCEPTION 'Bu flaş kuponun kotası tükendi.';
  END IF;

  INSERT INTO public.flash_coupon_redemptions (coupon_id, user_id)
  VALUES (v_coupon.id, v_user_id);

  UPDATE public.flash_coupons
    SET remaining_quota = remaining_quota - 1
    WHERE id = v_coupon.id;

  RETURN QUERY SELECT v_coupon.id, v_coupon.venue_name, v_coupon.offer_text, (v_coupon.remaining_quota - 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flash_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flash_coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stop_addition_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corridor_outreach_logs ENABLE ROW LEVEL SECURITY;

-- Profiles: public read, self write
CREATE POLICY "profiles_read_all" ON public.profiles FOR SELECT USING (TRUE);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Routes: public read, authenticated create, STRICT ONLY ORIGINAL CREATOR CAN EDIT/DELETE
CREATE POLICY "routes_read_all" ON public.routes FOR SELECT USING (TRUE);
CREATE POLICY "routes_insert_auth" ON public.routes FOR INSERT WITH CHECK (auth.uid() = creator_id);
CREATE POLICY "routes_update_creator_only" ON public.routes FOR UPDATE USING (auth.uid() = creator_id);
CREATE POLICY "routes_delete_creator_only" ON public.routes FOR DELETE USING (auth.uid() = creator_id);

-- Route participants
CREATE POLICY "participants_read_all" ON public.route_participants FOR SELECT USING (TRUE);
CREATE POLICY "participants_manage_own" ON public.route_participants FOR ALL USING (auth.uid() = user_id);

-- Stop addition requests: anyone authenticated can request; ONLY original route creator can approve/reject
CREATE POLICY "stop_req_read_all" ON public.stop_addition_requests FOR SELECT USING (TRUE);
CREATE POLICY "stop_req_insert_auth" ON public.stop_addition_requests FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "stop_req_decide_creator_only" ON public.stop_addition_requests FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM public.routes r
    WHERE r.id = stop_addition_requests.route_id
      AND r.creator_id = auth.uid()
  )
);

-- Merchants & products
CREATE POLICY "merchants_read_all" ON public.merchants FOR SELECT USING (TRUE);
CREATE POLICY "merchants_insert_owner" ON public.merchants FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "merchants_update_owner" ON public.merchants FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "merchant_products_read_all" ON public.merchant_products FOR SELECT USING (TRUE);
CREATE POLICY "merchant_products_manage_owner" ON public.merchant_products FOR ALL USING (
  EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = merchant_products.merchant_id AND m.owner_id = auth.uid())
);

-- Flash coupons & badges
CREATE POLICY "flash_coupons_read_all" ON public.flash_coupons FOR SELECT USING (TRUE);
CREATE POLICY "flash_coupons_insert_auth" ON public.flash_coupons FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "redemptions_own" ON public.flash_coupon_redemptions FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "badges_read_all" ON public.badges FOR SELECT USING (TRUE);
CREATE POLICY "badges_insert_auth" ON public.badges FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "user_badges_read_own" ON public.user_badges FOR SELECT USING (auth.uid() = user_id);

-- Chat rooms & messages (members only)
CREATE POLICY "chat_rooms_read_member" ON public.chat_rooms FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.chat_room_members cm WHERE cm.room_id = chat_rooms.id AND cm.user_id = auth.uid())
  OR created_by = auth.uid()
);
CREATE POLICY "chat_rooms_insert_auth" ON public.chat_rooms FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "chat_members_read" ON public.chat_room_members FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "chat_members_insert" ON public.chat_room_members FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "messages_read_member" ON public.messages FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.chat_room_members cm WHERE cm.room_id = messages.room_id AND cm.user_id = auth.uid())
);
CREATE POLICY "messages_insert_sender" ON public.messages FOR INSERT WITH CHECK (
  auth.uid() = sender_id
  AND EXISTS (SELECT 1 FROM public.chat_room_members cm WHERE cm.room_id = messages.room_id AND cm.user_id = auth.uid())
);

-- Posts & comments
CREATE POLICY "posts_read_all" ON public.posts FOR SELECT USING (TRUE);
CREATE POLICY "posts_manage_own" ON public.posts FOR ALL USING (auth.uid() = author_id);
CREATE POLICY "comments_read_all" ON public.post_comments FOR SELECT USING (TRUE);
CREATE POLICY "comments_insert_own" ON public.post_comments FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY "outreach_read_route_owner" ON public.corridor_outreach_logs FOR SELECT USING (TRUE);

-- ==============================================================================
-- SUPABASE STORAGE BUCKETS (Ride Photos & Avatars)
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('ride-photos', 'ride-photos', TRUE),
  ('avatars', 'avatars', TRUE),
  ('merchant-assets', 'merchant-assets', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "storage_public_read" ON storage.objects
  FOR SELECT USING (bucket_id IN ('ride-photos', 'avatars', 'merchant-assets'));

CREATE POLICY "storage_auth_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND bucket_id IN ('ride-photos', 'avatars', 'merchant-assets')
  );

-- ==============================================================================
-- 12. OFFICIAL OEM BRAND ARENA (BRAND CAMPAIGNS & AUTHORIZED DEALER CHECK-INS)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.brand_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  oem_partner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  brand_name TEXT NOT NULL,
  distributor_name TEXT NOT NULL DEFAULT '',
  corporate_color TEXT NOT NULL DEFAULT '#0057FF',
  verified_oem BOOLEAN NOT NULL DEFAULT TRUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  campaign_type TEXT NOT NULL CHECK (campaign_type IN ('brand_loyalty', 'open_showcase', 'segment_exclusive')),
  target_brand_filter TEXT,
  target_segment_filter TEXT,
  start_point TEXT NOT NULL,
  checkpoints JSONB NOT NULL DEFAULT '[]'::JSONB,
  dealer_name TEXT NOT NULL,
  dealer_city TEXT NOT NULL,
  dealer_location GEOGRAPHY(Point, 4326),
  route_geom GEOGRAPHY(LineString, 4326),
  waypoints JSONB NOT NULL DEFAULT '[]'::JSONB,
  distance_km INT NOT NULL DEFAULT 60 CHECK (distance_km > 0),
  date_time TEXT NOT NULL DEFAULT '',
  reward_type TEXT NOT NULL CHECK (reward_type IN ('free_service', 'oem_gear', 'track_day', 'grand_raffle')),
  reward_title TEXT NOT NULL,
  factory_badge_name TEXT NOT NULL,
  factory_badge_emblem TEXT NOT NULL DEFAULT 'curves',
  total_quota INT NOT NULL CHECK (total_quota > 0),
  remaining_quota INT NOT NULL CHECK (remaining_quota >= 0),
  budget_tl INT NOT NULL DEFAULT 0 CHECK (budget_tl >= 0),
  cover_image_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_brand_campaigns_dealer_geom ON public.brand_campaigns USING GIST (dealer_location);
CREATE INDEX IF NOT EXISTS idx_brand_campaigns_route_geom ON public.brand_campaigns USING GIST (route_geom);
CREATE INDEX IF NOT EXISTS idx_brand_campaigns_brand_filter ON public.brand_campaigns(brand_name, target_brand_filter);

CREATE TABLE IF NOT EXISTS public.brand_campaign_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.brand_campaigns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  gps_verified BOOLEAN NOT NULL DEFAULT FALSE,
  anti_cheat_passed BOOLEAN NOT NULL DEFAULT FALSE,
  certificate_qr_code TEXT NOT NULL UNIQUE,
  won_rank INT,
  dealer_checked_in BOOLEAN NOT NULL DEFAULT FALSE,
  dealer_checked_in_at TIMESTAMPTZ,
  factory_badge_awarded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (campaign_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_brand_entries_user ON public.brand_campaign_entries(user_id, created_at DESC);

-- D. Atomically complete an OEM Brand Arena ride after GPS Anti-Cheat verification
CREATE OR REPLACE FUNCTION public.complete_brand_campaign_ride(
  p_campaign_id UUID,
  p_anti_cheat_passed BOOLEAN
)
RETURNS TABLE (
  entry_id UUID,
  certificate_qr_code TEXT,
  won_rank INT,
  remaining_quota INT
) AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_camp RECORD;
  v_rank INT;
  v_code TEXT;
  v_entry_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT p_anti_cheat_passed THEN
    RAISE EXCEPTION 'GPS Anti-Cheat doğrulaması geçilmeden resmi marka sertifikası üretilemez.';
  END IF;

  SELECT * INTO v_camp FROM public.brand_campaigns WHERE id = p_campaign_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Marka kampanyası bulunamadı.';
  END IF;

  IF v_camp.remaining_quota <= 0 THEN
    RAISE EXCEPTION 'Kampanya ödül kotası doldu.';
  END IF;

  v_rank := (v_camp.total_quota - v_camp.remaining_quota) + 1;
  v_code := 'OEM-' || UPPER(LEFT(REGEXP_REPLACE(v_camp.brand_name, '[^a-zA-Z0-9]', '', 'g'), 4)) || '-' || LPAD((FLOOR(RANDOM() * 8999) + 1000)::TEXT, 4, '0');

  UPDATE public.brand_campaigns
    SET remaining_quota = remaining_quota - 1
    WHERE id = p_campaign_id;

  INSERT INTO public.brand_campaign_entries (
    campaign_id, user_id, gps_verified, anti_cheat_passed, certificate_qr_code, won_rank
  )
  VALUES (v_camp.id, v_user_id, TRUE, TRUE, v_code, v_rank)
  RETURNING id INTO v_entry_id;

  RETURN QUERY SELECT v_entry_id, v_code, v_rank, (v_camp.remaining_quota - 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- E. Authorized Dealer QR Check-in: approves reward delivery & awards rare OEM Factory Badge
CREATE OR REPLACE FUNCTION public.checkin_brand_dealer_qr(p_qr_code TEXT)
RETURNS TABLE (
  entry_id UUID,
  campaign_id UUID,
  brand_name TEXT,
  factory_badge_name TEXT,
  checked_in_at TIMESTAMPTZ
) AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_entry RECORD;
  v_camp RECORD;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_entry
  FROM public.brand_campaign_entries
  WHERE UPPER(certificate_qr_code) = UPPER(TRIM(p_qr_code))
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Geçersiz resmi marka sertifika QR kodu.';
  END IF;

  IF v_entry.dealer_checked_in THEN
    RAISE EXCEPTION 'Bu sertifika yetkili bayide daha önce onaylandı.';
  END IF;

  SELECT * INTO v_camp FROM public.brand_campaigns WHERE id = v_entry.campaign_id;

  IF v_entry.user_id <> v_user_id AND v_camp.oem_partner_id <> v_user_id THEN
    RAISE EXCEPTION 'Bu sertifikayı onaylama yetkiniz yok.';
  END IF;

  UPDATE public.brand_campaign_entries
    SET dealer_checked_in = TRUE,
        dealer_checked_in_at = v_now,
        factory_badge_awarded = TRUE
    WHERE id = v_entry.id;

  UPDATE public.profiles
    SET xp_current = xp_current + 500,
        leaderboard_points = leaderboard_points + 400,
        updated_at = v_now
    WHERE id = v_entry.user_id;

  RETURN QUERY SELECT v_entry.id, v_camp.id, v_camp.brand_name, v_camp.factory_badge_name, v_now;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS Policies for Brand Arena
ALTER TABLE public.brand_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_campaign_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "brand_campaigns_read_all" ON public.brand_campaigns FOR SELECT USING (TRUE);
CREATE POLICY "brand_campaigns_insert_oem" ON public.brand_campaigns FOR INSERT WITH CHECK (auth.uid() = oem_partner_id);
CREATE POLICY "brand_campaigns_update_oem" ON public.brand_campaigns FOR UPDATE USING (auth.uid() = oem_partner_id);

CREATE POLICY "brand_entries_read_own_or_oem" ON public.brand_campaign_entries FOR SELECT USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM public.brand_campaigns bc
    WHERE bc.id = brand_campaign_entries.campaign_id
      AND bc.oem_partner_id = auth.uid()
  )
);
CREATE POLICY "brand_entries_insert_own" ON public.brand_campaign_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "brand_entries_update_own_or_oem" ON public.brand_campaign_entries FOR UPDATE USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM public.brand_campaigns bc
    WHERE bc.id = brand_campaign_entries.campaign_id
      AND bc.oem_partner_id = auth.uid()
  )
);

-- 14. SHARED GROUP RIDE ALBUMS (Multi-Rider Photo Galleries)
CREATE TABLE IF NOT EXISTS public.shared_ride_albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID REFERENCES public.routes(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  date_label TEXT NOT NULL,
  region TEXT NOT NULL,
  cover_image_url TEXT NOT NULL DEFAULT '',
  participant_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.shared_album_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID NOT NULL REFERENCES public.shared_ride_albums(id) ON DELETE CASCADE,
  uploader_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  likes_count INT NOT NULL DEFAULT 0,
  tagged_user_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.shared_ride_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_album_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shared_albums_read_all" ON public.shared_ride_albums FOR SELECT USING (TRUE);
CREATE POLICY "shared_album_photos_read_all" ON public.shared_album_photos FOR SELECT USING (TRUE);
CREATE POLICY "shared_album_photos_insert_own" ON public.shared_album_photos FOR INSERT WITH CHECK (auth.uid() = uploader_id);

-- 15. IN-APP EQUIPMENT MARKETPLACE ORDERS & AUTOMATIC 5% / 95% SPLIT PAYMENT LEDGER
CREATE TABLE IF NOT EXISTS public.marketplace_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  delivery_code TEXT UNIQUE NOT NULL,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  delivery_method TEXT NOT NULL CHECK (delivery_method IN ('cargo', 'store_pickup')),
  shipping_address TEXT,
  pickup_route_note TEXT,
  payment_gateway TEXT NOT NULL CHECK (payment_gateway IN ('iyzico', 'paytr')),
  gateway_transaction_ref TEXT NOT NULL,
  subtotal_tl INT NOT NULL CHECK (subtotal_tl >= 0),
  shipping_tl INT NOT NULL DEFAULT 0 CHECK (shipping_tl >= 0),
  grand_total_tl INT NOT NULL CHECK (grand_total_tl >= 0),
  platform_commission_rate NUMERIC(4, 3) NOT NULL DEFAULT 0.050,
  platform_commission_tl INT NOT NULL CHECK (platform_commission_tl >= 0),
  merchant_payout_tl INT NOT NULL CHECK (merchant_payout_tl >= 0),
  status TEXT NOT NULL DEFAULT 'Hazırlanıyor'
    CHECK (status IN ('Hazırlanıyor', 'Kargoda / Teslime Hazır', 'Teslim Edildi')),
  unread_by_merchant BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.marketplace_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.marketplace_orders(id) ON DELETE CASCADE,
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.merchant_products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  size_label TEXT NOT NULL DEFAULT 'Standart',
  color_label TEXT NOT NULL DEFAULT 'Karbon Siyah',
  unit_price_tl INT NOT NULL CHECK (unit_price_tl > 0),
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0)
);

CREATE TABLE IF NOT EXISTS public.marketplace_payout_splits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.marketplace_orders(id) ON DELETE CASCADE,
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  merchant_iban TEXT NOT NULL,
  gross_amount_tl INT NOT NULL CHECK (gross_amount_tl > 0),
  merchant_payout_tl INT NOT NULL CHECK (merchant_payout_tl >= 0),
  platform_fee_tl INT NOT NULL CHECK (platform_fee_tl >= 0),
  transfer_status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (transfer_status IN ('scheduled', 'settled', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.marketplace_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_payout_splits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mkt_orders_buyer_or_merchant_read" ON public.marketplace_orders FOR SELECT USING (
  auth.uid() = buyer_id
  OR EXISTS (
    SELECT 1 FROM public.marketplace_payout_splits mps
    JOIN public.merchants m ON m.id = mps.merchant_id
    WHERE mps.order_id = marketplace_orders.id AND m.owner_id = auth.uid()
  )
);
CREATE POLICY "mkt_orders_buyer_insert" ON public.marketplace_orders FOR INSERT WITH CHECK (auth.uid() = buyer_id);
CREATE POLICY "mkt_items_read" ON public.marketplace_order_items FOR SELECT USING (TRUE);
CREATE POLICY "mkt_splits_read_own" ON public.marketplace_payout_splits FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.marketplace_orders o WHERE o.id = marketplace_payout_splits.order_id AND o.buyer_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.merchants m WHERE m.id = marketplace_payout_splits.merchant_id AND m.owner_id = auth.uid()
  )
);

-- ==============================================================================
-- SUPABASE REALTIME PUBLICATION
-- ==============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.routes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.route_participants;
ALTER PUBLICATION supabase_realtime ADD TABLE public.flash_coupons;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stop_addition_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE public.brand_campaigns;
ALTER PUBLICATION supabase_realtime ADD TABLE public.brand_campaign_entries;
ALTER PUBLICATION supabase_realtime ADD TABLE public.shared_album_photos;
ALTER PUBLICATION supabase_realtime ADD TABLE public.marketplace_orders;
