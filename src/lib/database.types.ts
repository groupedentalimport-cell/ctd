// Auto-generated type map for Supabase client.
// In production, generate with: npx supabase gen types typescript

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      tenants: {
        Row: {
          id: string;
          name: string;
          slug: string;
          status: string;
          llm_provider: string;
          llm_api_key: string | null;
          created_at: string;
          created_by: string | null;
        };
        Insert: Omit<Database['public']['Tables']['tenants']['Row'], 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['tenants']['Insert']>;
      };
      profiles: {
        Row: {
          id: string;
          tenant_id: string | null;
          full_name: string;
          role: string;
          status: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at'> & {
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
      projects: {
        Row: {
          id: string;
          tenant_id: string;
          name: string;
          molecule_name: string | null;
          ctd_type: string | null;
          regulatory_authority: string | null;
          ctd_profile: Json | null;
          status: string;
          qc_report: Json | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database['public']['Tables']['projects']['Row'],
          'id' | 'created_at' | 'updated_at'
        > & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['projects']['Insert']>;
      };
      documents: {
        Row: {
          id: string;
          tenant_id: string;
          project_id: string;
          file_name: string;
          file_path: string;
          file_type: string;
          doc_category: string | null;
          doc_category_confirmed: boolean;
          file_hash: string | null;
          status: string;
          uploaded_by: string | null;
          uploaded_at: string;
        };
        Insert: Omit<Database['public']['Tables']['documents']['Row'], 'id' | 'uploaded_at'> & {
          id?: string;
          uploaded_at?: string;
        };
        Update: Partial<Database['public']['Tables']['documents']['Insert']>;
      };
      extractions: {
        Row: {
          id: string;
          tenant_id: string;
          document_id: string;
          project_id: string;
          ctd_section: string;
          field_key: string;
          extracted_value: string | null;
          source_page: number | null;
          confidence_score: number | null;
          llm_model: string | null;
          extracted_at: string;
        };
        Insert: Omit<Database['public']['Tables']['extractions']['Row'], 'id' | 'extracted_at'> & {
          id?: string;
          extracted_at?: string;
        };
        Update: Partial<Database['public']['Tables']['extractions']['Insert']>;
      };
      conflicts: {
        Row: {
          id: string;
          tenant_id: string;
          project_id: string;
          ctd_section: string;
          field_key: string;
          conflict_type: string;
          extraction_ids: string[];
          resolved: boolean;
          resolved_by: string | null;
          resolved_at: string | null;
          chosen_extraction_id: string | null;
        };
        Insert: Omit<Database['public']['Tables']['conflicts']['Row'], 'id'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['conflicts']['Insert']>;
      };
      ctd_form_entries: {
        Row: {
          id: string;
          tenant_id: string;
          project_id: string;
          ctd_section: string;
          field_key: string;
          field_value: string | null;
          source_extraction_id: string | null;
          entry_status: string;
          review_status: string;
          reviewed_by: string | null;
          approved_by: string | null;
          annotation: string | null;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['ctd_form_entries']['Row'], 'id' | 'updated_at'> & {
          id?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['ctd_form_entries']['Insert']>;
      };
      audit_log: {
        Row: {
          id: string;
          tenant_id: string | null;
          project_id: string | null;
          user_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          old_value: Json | null;
          new_value: Json | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['audit_log']['Row'], 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['audit_log']['Insert']>;
      };
      tenant_settings: {
        Row: {
          id: string;
          tenant_id: string;
          settings: Json;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['tenant_settings']['Row'], 'id' | 'updated_at'> & {
          id?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['tenant_settings']['Insert']>;
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_current_tenant_id: {
        Args: Record<string, never>;
        Returns: string;
      };
      has_role: {
        Args: { required_role: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
  };
}
