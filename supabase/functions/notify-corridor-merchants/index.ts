// ==============================================================================
// VULQ Supabase Edge Function: notify-corridor-merchants
// Triggered when a rider publishes a new route.
// Uses PostGIS ST_DWithin (2 km corridor) to find cafes, restaurants & gear shops:
//   1) VULQ Member Venues  -> Instant Push Notification (FCM / APNs)
//   2) Non-Member Venues   -> Automated WhatsApp Business API / Twilio SMS Invite
// ==============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

interface NotifyRequestBody {
  routeId: string;
  radiusMeters?: number;
}

interface CorridorMerchantRow {
  merchant_id: string;
  name: string;
  category: string;
  distance_km: number;
  is_vulq_member: boolean;
  google_phone: string | null;
  push_token: string | null;
}

function getCorsHeaders(req: Request): Record<string, string> {
  const allowedOrigin = Deno.env.get('ALLOWED_ORIGIN') || 'https://app.vulq.com';
  const requestOrigin = req.headers.get('origin') || '';
  const originToReflect =
    requestOrigin === allowedOrigin ||
    requestOrigin.startsWith('capacitor://') ||
    requestOrigin.startsWith('ionic://') ||
    requestOrigin === 'http://localhost' ||
    requestOrigin === 'https://localhost'
      ? requestOrigin
      : allowedOrigin;

  return {
    'Access-Control-Allow-Origin': originToReflect,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

async function sendFcmPushNotification(
  pushToken: string,
  title: string,
  body: string,
  routeId: string
): Promise<'sent' | 'skipped_no_key' | 'failed'> {
  const fcmServerKey = Deno.env.get('FCM_SERVER_KEY');
  if (!fcmServerKey || !pushToken) return 'skipped_no_key';

  try {
    const response = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `key=${fcmServerKey}`,
      },
      body: JSON.stringify({
        to: pushToken,
        notification: { title, body, sound: 'default' },
        data: { routeId, type: 'corridor_ride_alert' },
      }),
    });
    return response.ok ? 'sent' : 'failed';
  } catch {
    return 'failed';
  }
}

async function sendWhatsAppOrSmsOutreach(
  phoneE164: string,
  messageText: string
): Promise<'sent_whatsapp' | 'sent_sms' | 'skipped_no_credentials' | 'failed'> {
  const waToken = Deno.env.get('WHATSAPP_API_TOKEN');
  const waPhoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');

  // 1) Try WhatsApp Business Cloud API first
  if (waToken && waPhoneNumberId) {
    try {
      const cleanedPhone = phoneE164.replace(/[^\d]/g, '');
      const waResp = await fetch(
        `https://graph.facebook.com/v20.0/${encodeURIComponent(waPhoneNumberId)}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${waToken}`,
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: cleanedPhone,
            type: 'text',
            text: { body: messageText },
          }),
        }
      );
      if (waResp.ok) return 'sent_whatsapp';
    } catch {
      // Fallback to Twilio SMS below
    }
  }

  // 2) Fallback to Twilio SMS API
  const twilioSid = Deno.env.get('TWILIO_ACCOUNT_SID');
  const twilioToken = Deno.env.get('TWILIO_AUTH_TOKEN');
  const twilioFrom = Deno.env.get('TWILIO_FROM_NUMBER');
  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const params = new URLSearchParams({
        To: phoneE164,
        From: twilioFrom,
        Body: messageText,
      });
      const smsResp = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twilioSid)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${btoa(`${twilioSid}:${twilioToken}`)}`,
          },
          body: params.toString(),
        }
      );
      if (smsResp.ok) return 'sent_sms';
      return 'failed';
    } catch {
      return 'failed';
    }
  }

  return 'skipped_no_credentials';
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // 1. Verify caller JWT
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Missing bearer token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      return new Response(JSON.stringify({ error: 'Supabase environment not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify the JWT with the user-scoped client
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Validate payload
    const body = (await req.json()) as Partial<NotifyRequestBody>;
    const routeId = typeof body.routeId === 'string' ? body.routeId.trim() : '';
    const radiusMeters = Math.min(5000, Math.max(500, Number(body.radiusMeters ?? 2000)));
    if (!routeId) {
      return new Response(JSON.stringify({ error: 'routeId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // 3. Verify route exists and fetch metadata + participant count
    const { data: routeRow, error: routeErr } = await adminClient
      .from('routes')
      .select('id, title, date_time, creator_id')
      .eq('id', routeId)
      .single();

    if (routeErr || !routeRow) {
      return new Response(JSON.stringify({ error: 'Route not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (routeRow.creator_id !== user.id) {
      return new Response(JSON.stringify({ error: 'Forbidden: Only route creator can trigger scan' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { count: participantCount } = await adminClient
      .from('route_participants')
      .select('id', { count: 'exact', head: true })
      .eq('route_id', routeId);

    const riderCount = Math.max(8, (participantCount ?? 1) + 12);

    // 4. PostGIS ST_DWithin 2 km corridor query
    const { data: corridorVenues, error: rpcErr } = await adminClient.rpc(
      'find_corridor_merchants',
      {
        p_route_id: routeId,
        p_radius_meters: radiusMeters,
      }
    );

    if (rpcErr) {
      return new Response(JSON.stringify({ error: 'Spatial corridor query failed' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const venues = (corridorVenues ?? []) as CorridorMerchantRow[];
    let inAppPushCount = 0;
    let externalOutreachCount = 0;
    const logsToInsert = [];

    // 5. Dispatch dual-channel notifications
    for (const venue of venues) {
      if (venue.is_vulq_member) {
        const pushTitle = 'VULQ Konvoy Yaklaşıyor!';
        const pushBody = `${routeRow.title} üzerindeki mekanınızdan ${routeRow.date_time} tarihinde ~${riderCount} motorcu geçecek! Hemen flaş indirim kuponu yayınlayın.`;
        const status = await sendFcmPushNotification(
          venue.push_token ?? '',
          pushTitle,
          pushBody,
          routeId
        );
        inAppPushCount += 1;
        logsToInsert.push({
          route_id: routeId,
          merchant_id: venue.merchant_id,
          venue_name: venue.name,
          distance_km: venue.distance_km,
          outreach_channel: 'in_app_push',
          outreach_message: pushBody,
          delivery_status: status,
        });
      } else if (venue.google_phone) {
        const waBody = `Merhaba ${venue.name}, VULQ uygulamasından ${riderCount} motorculuk bir grup ${routeRow.date_time} saatinde güzergahınızdan geçecek. Onları mekanınıza çekmek için ücretsiz flaş indirim kuponu yayınlayın: https://app.vulq.com/partner`;
        const status = await sendWhatsAppOrSmsOutreach(venue.google_phone, waBody);
        externalOutreachCount += 1;
        logsToInsert.push({
          route_id: routeId,
          merchant_id: venue.merchant_id,
          venue_name: venue.name,
          distance_km: venue.distance_km,
          outreach_channel: 'ai_whatsapp_sms',
          outreach_message: waBody,
          delivery_status: status,
        });
      }
    }

    if (logsToInsert.length > 0) {
      await adminClient.from('corridor_outreach_logs').insert(logsToInsert);
    }

    await adminClient
      .from('routes')
      .update({ scanned_venue_count: venues.length })
      .eq('id', routeId);

    return new Response(
      JSON.stringify({
        ok: true,
        routeId,
        detectedCount: venues.length,
        inAppPushCount,
        externalOutreachCount,
        venues: logsToInsert,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('notify-corridor-merchants error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
