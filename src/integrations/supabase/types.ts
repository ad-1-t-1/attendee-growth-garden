export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      assumptions: {
        Row: {
          base: number
          high: number
          id: string
          key: string
          label: string
          low: number
          type: string
        }
        Insert: {
          base?: number
          high?: number
          id?: string
          key: string
          label: string
          low?: number
          type?: string
        }
        Update: {
          base?: number
          high?: number
          id?: string
          key?: string
          label?: string
          low?: number
          type?: string
        }
        Relationships: []
      }
      campaign_funnel: {
        Row: {
          attended: number
          campaign_name: string
          confirmed: number
          id: string
          identified: number
          opted_out: number
          registered: number
          spend_inr: number
          updated_at: string
        }
        Insert: {
          attended?: number
          campaign_name: string
          confirmed?: number
          id?: string
          identified?: number
          opted_out?: number
          registered?: number
          spend_inr?: number
          updated_at?: string
        }
        Update: {
          attended?: number
          campaign_name?: string
          confirmed?: number
          id?: string
          identified?: number
          opted_out?: number
          registered?: number
          spend_inr?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_funnel_campaign_name_fkey"
            columns: ["campaign_name"]
            isOneToOne: true
            referencedRelation: "campaigns"
            referencedColumns: ["name"]
          },
        ]
      }
      campaigns: {
        Row: {
          channel: string
          created_at: string
          id: string
          name: string
          status: string
        }
        Insert: {
          channel?: string
          created_at?: string
          id?: string
          name: string
          status?: string
        }
        Update: {
          channel?: string
          created_at?: string
          id?: string
          name?: string
          status?: string
        }
        Relationships: []
      }
      daily_metrics: {
        Row: {
          campaign_name: string
          clicks: number | null
          date: string
          id: string
          impressions: number | null
          landing_page_sessions: number | null
          registration_starts: number
          reported_reach: number | null
          spend_inr: number
        }
        Insert: {
          campaign_name: string
          clicks?: number | null
          date: string
          id?: string
          impressions?: number | null
          landing_page_sessions?: number | null
          registration_starts?: number
          reported_reach?: number | null
          spend_inr?: number
        }
        Update: {
          campaign_name?: string
          clicks?: number | null
          date?: string
          id?: string
          impressions?: number | null
          landing_page_sessions?: number | null
          registration_starts?: number
          reported_reach?: number | null
          spend_inr?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_metrics_campaign_name_fkey"
            columns: ["campaign_name"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["name"]
          },
        ]
      }
      targets: {
        Row: {
          budget_inr: number
          id: string
          identified: number
          registrations: number
          version: string
          visitors: number
        }
        Insert: {
          budget_inr: number
          id?: string
          identified: number
          registrations: number
          version: string
          visitors: number
        }
        Update: {
          budget_inr?: number
          id?: string
          identified?: number
          registrations?: number
          version?: string
          visitors?: number
        }
        Relationships: []
      }
      tasks: {
        Row: {
          campaign: string
          created_at: string
          due_date: string | null
          id: string
          owner: string
          status: string
          title: string
        }
        Insert: {
          campaign?: string
          created_at?: string
          due_date?: string | null
          id?: string
          owner?: string
          status?: string
          title: string
        }
        Update: {
          campaign?: string
          created_at?: string
          due_date?: string | null
          id?: string
          owner?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
