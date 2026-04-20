// =============================================================================
// Edge Function: Parse Document [M09 stub]
// Deploy with: supabase functions deploy parse-document
// =============================================================================

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { document_id, tenant_id } = (await req.json()) as {
      document_id: string;
      tenant_id: string;
    };

    if (!document_id || !tenant_id) {
      throw new Error('document_id and tenant_id are required');
    }

    // Update status to parsing
    await supabase
      .from('documents')
      .update({ status: 'parsing' })
      .eq('id', document_id)
      .eq('tenant_id', tenant_id);

    // Download file from Storage
    const { data: doc } = await supabase
      .from('documents')
      .select('file_path, file_type')
      .eq('id', document_id)
      .single();

    if (!doc) throw new Error('Document not found');

    const { data: fileData } = await supabase.storage
      .from('documents')
      .download(doc.file_path);

    if (!fileData) throw new Error('Failed to download file');

    // Parse based on file type (simplified — full implementation in M09)
    const text = await fileData.text();

    // Store parsed text
    const parsedPath = `${tenant_id}/parsed/${document_id}.json`;
    await supabase.storage
      .from('documents')
      .upload(parsedPath, JSON.stringify({ text, chunks: [] }), {
        upsert: true,
        contentType: 'application/json',
      });

    // Update status
    await supabase
      .from('documents')
      .update({ status: 'parsed' })
      .eq('id', document_id);

    // Audit log
    await supabase.from('audit_log').insert({
      tenant_id,
      action: 'update',
      entity_type: 'document',
      entity_id: document_id,
      new_value: { status: 'parsed' },
    });

    return new Response(
      JSON.stringify({ success: true, document_id }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
