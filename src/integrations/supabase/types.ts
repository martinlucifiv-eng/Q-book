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
      bookings: {
        Row: {
          booking_date: string
          cancelled_by: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_phone: string | null
          duration_min: number
          id: string
          idempotency_key: string | null
          notes: string | null
          price: number
          provider_application_id: string | null
          provider_key: string
          provider_name: string
          reference: string
          service_id: string
          service_name: string
          slot_time: string
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_date: string
          cancelled_by?: string | null
          created_at?: string
          customer_id: string
          customer_name: string
          customer_phone?: string | null
          duration_min?: number
          id?: string
          idempotency_key?: string | null
          notes?: string | null
          price: number
          provider_application_id?: string | null
          provider_key: string
          provider_name: string
          reference?: string
          service_id: string
          service_name: string
          slot_time: string
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Update: {
          booking_date?: string
          cancelled_by?: string | null
          created_at?: string
          customer_id?: string
          customer_name?: string
          customer_phone?: string | null
          duration_min?: number
          id?: string
          idempotency_key?: string | null
          notes?: string | null
          price?: number
          provider_application_id?: string | null
          provider_key?: string
          provider_name?: string
          reference?: string
          service_id?: string
          service_name?: string
          slot_time?: string
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_provider_application_id_fkey"
            columns: ["provider_application_id"]
            isOneToOne: false
            referencedRelation: "provider_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_provider_application_id_fkey"
            columns: ["provider_application_id"]
            isOneToOne: false
            referencedRelation: "provider_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      category_settings: {
        Row: {
          category_id: string
          updated_at: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          category_id: string
          updated_at?: string
          visible?: boolean
        }
        Update: {
          category_id?: string
          updated_at?: string
          visible?: boolean
        }
        Relationships: []
      }
      consent_records: {
        Row: {
          accepted_at: string
          booking_id: string | null
          created_at: string
          document_type: string
          document_version: string
          id: string
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          booking_id?: string | null
          created_at?: string
          document_type: string
          document_version: string
          id?: string
          source: string
          user_id: string
        }
        Update: {
          accepted_at?: string
          booking_id?: string | null
          created_at?: string
          document_type?: string
          document_version?: string
          id?: string
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consent_records_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          provider_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          provider_key: string
          user_id: string
        }
        Update: {
          created_at?: string
          provider_key?: string
          user_id?: string
        }
        Relationships: []
      }
      provider_applications: {
        Row: {
          about: string | null
          area: string | null
          business_name: string
          category: string
          city: string
          close_time: string | null
          created_at: string
          id: string
          open_days: string[]
          open_time: string | null
          owner_name: string | null
          phone: string | null
          reviewed_at: string | null
          services: NonNullable<Json>
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          area?: string | null
          business_name: string
          category: string
          city: string
          close_time?: string | null
          created_at?: string
          id?: string
          open_days?: string[]
          open_time?: string | null
          owner_name?: string | null
          phone?: string | null
          reviewed_at?: string | null
          services?: NonNullable<Json>
          status?: string
          user_id: string
        }
        Update: {
          about?: string | null
          area?: string | null
          business_name?: string
          category?: string
          city?: string
          close_time?: string | null
          created_at?: string
          id?: string
          open_days?: string[]
          open_time?: string | null
          owner_name?: string | null
          phone?: string | null
          reviewed_at?: string | null
          services?: NonNullable<Json>
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          author_name: string
          body: string | null
          booking_id: string
          created_at: string
          customer_id: string
          id: string
          provider_application_id: string | null
          provider_key: string
          punctuality: number | null
          quality: number | null
          rating: number
          value: number | null
        }
        ComputedFields: never
        Insert: {
          author_name: string
          body?: string | null
          booking_id: string
          created_at?: string
          customer_id: string
          id?: string
          provider_application_id?: string | null
          provider_key: string
          punctuality?: number | null
          quality?: number | null
          rating: number
          value?: number | null
        }
        Update: {
          author_name?: string
          body?: string | null
          booking_id?: string
          created_at?: string
          customer_id?: string
          id?: string
          provider_application_id?: string | null
          provider_key?: string
          punctuality?: number | null
          quality?: number | null
          rating?: number
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_provider_application_id_fkey"
            columns: ["provider_application_id"]
            isOneToOne: false
            referencedRelation: "provider_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_provider_application_id_fkey"
            columns: ["provider_application_id"]
            isOneToOne: false
            referencedRelation: "provider_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      provider_listings: {
        Row: {
          about: string | null
          area: string | null
          avg_rating: number | null
          business_name: string | null
          category: string | null
          city: string | null
          close_time: string | null
          created_at: string | null
          id: string | null
          open_days: string[] | null
          open_time: string | null
          phone: string | null
          review_count: number | null
          services: Json | null
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          area?: string | null
          avg_rating?: never
          business_name?: string | null
          category?: string | null
          city?: string | null
          close_time?: string | null
          created_at?: string | null
          id?: string | null
          open_days?: string[] | null
          open_time?: string | null
          phone?: string | null
          review_count?: never
          services?: Json | null
        }
        Update: {
          about?: string | null
          area?: string | null
          avg_rating?: never
          business_name?: string | null
          category?: string | null
          city?: string | null
          close_time?: string | null
          created_at?: string | null
          id?: string | null
          open_days?: string[] | null
          open_time?: string | null
          phone?: string | null
          review_count?: never
          services?: Json | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      approve_provider_application: {
        Args: { p_app_id: string }
        Returns: undefined
      }
      become_provider: { Args: Record<PropertyKey, never>; Returns: undefined }
      cancel_booking: {
        Args: { p_booking_id: string }
        Returns: {
          booking_date: string
          cancelled_by: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_phone: string | null
          duration_min: number
          id: string
          idempotency_key: string | null
          notes: string | null
          price: number
          provider_application_id: string | null
          provider_key: string
          provider_name: string
          reference: string
          service_id: string
          service_name: string
          slot_time: string
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_booking: {
        Args: {
          p_customer_name: string
          p_customer_phone: string
          p_date: string
          p_demo_duration?: number
          p_demo_price?: number
          p_demo_provider_name?: string
          p_demo_service_name?: string
          p_idempotency_key: string
          p_notes: string
          p_provider_key: string
          p_service_id: string
          p_time: string
        }
        Returns: {
          booking_date: string
          cancelled_by: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_phone: string | null
          duration_min: number
          id: string
          idempotency_key: string | null
          notes: string | null
          price: number
          provider_application_id: string | null
          provider_key: string
          provider_name: string
          reference: string
          service_id: string
          service_name: string
          slot_time: string
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_booking_with_consent: {
        Args: {
          p_accept_policies: boolean
          p_confirm_adult: boolean
          p_customer_name: string
          p_customer_phone: string
          p_date: string
          p_demo_duration: number
          p_demo_price: number
          p_demo_provider_name: string
          p_demo_service_name: string
          p_idempotency_key: string
          p_notes: string
          p_privacy_version: string
          p_provider_key: string
          p_service_id: string
          p_terms_version: string
          p_time: string
        }
        Returns: {
          booking_date: string
          cancelled_by: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_phone: string | null
          duration_min: number
          id: string
          idempotency_key: string | null
          notes: string | null
          price: number
          provider_application_id: string | null
          provider_key: string
          provider_name: string
          reference: string
          service_id: string
          service_name: string
          slot_time: string
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_booked_slots: {
        Args: { p_date: string; p_provider_key: string }
        Returns: {
          duration_min: number
          slot_time: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      reject_provider_application: {
        Args: { p_app_id: string }
        Returns: undefined
      }
      reschedule_booking: {
        Args: { p_booking_id: string; p_date: string; p_time: string }
        Returns: {
          booking_date: string
          cancelled_by: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_phone: string | null
          duration_min: number
          id: string
          idempotency_key: string | null
          notes: string | null
          price: number
          provider_application_id: string | null
          provider_key: string
          provider_name: string
          reference: string
          service_id: string
          service_name: string
          slot_time: string
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_booking_status: {
        Args: {
          p_booking_id: string
          p_status: Database["public"]["Enums"]["booking_status"]
        }
        Returns: {
          booking_date: string
          cancelled_by: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_phone: string | null
          duration_min: number
          id: string
          idempotency_key: string | null
          notes: string | null
          price: number
          provider_application_id: string | null
          provider_key: string
          provider_name: string
          reference: string
          service_id: string
          service_name: string
          slot_time: string
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      slot_is_bookable: {
        Args: { p_date: string; p_time: string }
        Returns: boolean
      }
      submit_review: {
        Args: {
          p_body: string
          p_booking_id: string
          p_punctuality: number
          p_quality: number
          p_rating: number
          p_value: number
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "provider" | "customer"
      booking_status: "pending" | "confirmed" | "completed" | "cancelled"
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
    Enums: {
      app_role: ["admin", "provider", "customer"],
      booking_status: ["pending", "confirmed", "completed", "cancelled"],
    },
  },
} as const
