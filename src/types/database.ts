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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      analytics_properties: {
        Row: {
          canonical_url: string
          consent_required: boolean
          created_at: string
          display_name: string
          id: string
          merchant_id: string | null
          owner_user_id: string | null
          property_kind: string
          public_key: string
          store_id: string | null
          tracking_status: string
          updated_at: string
          verification_expires_at: string | null
          verification_token: string | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          canonical_url: string
          consent_required?: boolean
          created_at?: string
          display_name: string
          id?: string
          merchant_id?: string | null
          owner_user_id?: string | null
          property_kind: string
          public_key?: string
          store_id?: string | null
          tracking_status?: string
          updated_at?: string
          verification_expires_at?: string | null
          verification_token?: string | null
          verified_at?: string | null
        }
        Update: {
          canonical_url?: string
          consent_required?: boolean
          created_at?: string
          display_name?: string
          id?: string
          merchant_id?: string | null
          owner_user_id?: string | null
          property_kind?: string
          public_key?: string
          store_id?: string | null
          tracking_status?: string
          updated_at?: string
          verification_expires_at?: string | null
          verification_token?: string | null
          verified_at?: string | null
        }
        Relationships: []
      }
      analytics_property_rate_limits: {
        Row: {
          event_count: number
          property_id: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          event_count?: number
          property_id: string
          window_started_at: string
        }
        Update: {
          event_count?: number
          property_id?: string
          window_started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "analytics_property_rate_limits_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: true
            referencedRelation: "analytics_properties"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          id: number
          metadata: NonNullable<Json>
          resource_id: string | null
          resource_type: string
          store_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          id?: never
          metadata?: NonNullable<Json>
          resource_id?: string | null
          resource_type: string
          store_id?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          id?: never
          metadata?: NonNullable<Json>
          resource_id?: string | null
          resource_type?: string
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      collection_products: {
        Row: {
          collection_id: string
          position: number
          product_id: string
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          position?: number
          product_id: string
        }
        Update: {
          collection_id?: string
          position?: number
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collection_products_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_products_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "storefront_collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "storefront_products"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_published: boolean
          name: string
          position: number
          slug: string
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          name: string
          position?: number
          slug: string
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          name?: string
          position?: number
          slug?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "collections_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collections_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          auth_user_id: string | null
          created_at: string
          email: string
          first_name: string | null
          id: string
          last_name: string | null
          marketing_consent: boolean
          marketing_consent_at: string | null
          phone: string | null
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          created_at?: string
          email: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          marketing_consent?: boolean
          marketing_consent_at?: string | null
          phone?: string | null
          store_id: string
          updated_at?: string
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string
          email?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          marketing_consent?: boolean
          marketing_consent_at?: string | null
          phone?: string | null
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_store_registry: {
        Row: {
          created_at: string
          created_by: string
          demo_user_id: string | null
          notes: string | null
          status: string
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          demo_user_id?: string | null
          notes?: string | null
          status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          demo_user_id?: string | null
          notes?: string | null
          status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "demo_store_registry_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demo_store_registry_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      deployment_approvals: {
        Row: {
          approved_at: string | null
          approver_email: string
          attempts: number
          commit_sha: string
          created_at: string
          created_by: string
          expires_at: string
          id: string
          otp_hash: string
          project_slug: string
          status: string
          target_environment: string
          vercel_project_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approver_email: string
          attempts?: number
          commit_sha: string
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          otp_hash: string
          project_slug: string
          status?: string
          target_environment: string
          vercel_project_id: string
        }
        Update: {
          approved_at?: string | null
          approver_email?: string
          attempts?: number
          commit_sha?: string
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          otp_hash?: string
          project_slug?: string
          status?: string
          target_environment?: string
          vercel_project_id?: string
        }
        Relationships: []
      }
      eft_payment_proofs: {
        Row: {
          created_at: string
          file_size: number
          id: string
          mime_type: string
          order_id: string
          original_filename: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          storage_path: string
          store_id: string
          submitted_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_size: number
          id?: string
          mime_type: string
          order_id: string
          original_filename: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          storage_path: string
          store_id: string
          submitted_at?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          file_size?: number
          id?: string
          mime_type?: string
          order_id?: string
          original_filename?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          storage_path?: string
          store_id?: string
          submitted_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "eft_payment_proofs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eft_payment_proofs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eft_payment_proofs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      eft_proof_tokens: {
        Row: {
          created_at: string
          expires_at: string
          order_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          order_id: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          order_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "eft_proof_tokens_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      elevate_accounts: {
        Row: {
          business_name: string | null
          created_at: string
          onboarding_status: string
          updated_at: string
          user_id: string
          website_platform: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          business_name?: string | null
          created_at?: string
          onboarding_status?: string
          updated_at?: string
          user_id: string
          website_platform?: string
          website_url?: string | null
        }
        Update: {
          business_name?: string | null
          created_at?: string
          onboarding_status?: string
          updated_at?: string
          user_id?: string
          website_platform?: string
          website_url?: string | null
        }
        Relationships: []
      }
      elevate_prospect_conversions: {
        Row: {
          business_description: string | null
          business_name: string
          business_phone: string | null
          business_website: string | null
          created_at: string
          failure_code: string | null
          id: string
          matched_auth_user_id: string | null
          merchant_email: string | null
          merchant_name: string
          metadata: NonNullable<Json>
          provisioned_store_id: string | null
          request_id: string
          source_owner_user_id: string
          source_prospect_id: string
          source_system: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_description?: string | null
          business_name: string
          business_phone?: string | null
          business_website?: string | null
          created_at?: string
          failure_code?: string | null
          id?: string
          matched_auth_user_id?: string | null
          merchant_email?: string | null
          merchant_name: string
          metadata?: NonNullable<Json>
          provisioned_store_id?: string | null
          request_id: string
          source_owner_user_id: string
          source_prospect_id: string
          source_system?: string
          status?: string
          updated_at?: string
        }
        Update: {
          business_description?: string | null
          business_name?: string
          business_phone?: string | null
          business_website?: string | null
          created_at?: string
          failure_code?: string | null
          id?: string
          matched_auth_user_id?: string | null
          merchant_email?: string | null
          merchant_name?: string
          metadata?: NonNullable<Json>
          provisioned_store_id?: string | null
          request_id?: string
          source_owner_user_id?: string
          source_prospect_id?: string
          source_system?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "elevate_prospect_conversions_provisioned_store_id_fkey"
            columns: ["provisioned_store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "elevate_prospect_conversions_provisioned_store_id_fkey"
            columns: ["provisioned_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      elevate_session_bridge: {
        Row: {
          access_token: string
          code_hash: string
          consumed_at: string | null
          created_at: string
          expires_at: string
          refresh_token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          refresh_token: string
          user_id: string
        }
        Update: {
          access_token?: string
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          refresh_token?: string
          user_id?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          created_at: string
          currency: string
          customer_snapshot: NonNullable<Json>
          discount_total: number
          grand_total: number
          id: string
          invoice_number: number
          issued_at: string
          line_items_snapshot: NonNullable<Json>
          order_id: string
          seller_snapshot: NonNullable<Json>
          shipping_total: number
          status: string
          store_id: string
          subtotal: number
          tax_total: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          customer_snapshot?: NonNullable<Json>
          discount_total?: number
          grand_total: number
          id?: string
          invoice_number?: never
          issued_at?: string
          line_items_snapshot?: NonNullable<Json>
          order_id: string
          seller_snapshot?: NonNullable<Json>
          shipping_total?: number
          status?: string
          store_id: string
          subtotal: number
          tax_total?: number
        }
        Update: {
          created_at?: string
          currency?: string
          customer_snapshot?: NonNullable<Json>
          discount_total?: number
          grand_total?: number
          id?: string
          invoice_number?: never
          issued_at?: string
          line_items_snapshot?: NonNullable<Json>
          order_id?: string
          seller_snapshot?: NonNullable<Json>
          shipping_total?: number
          status?: string
          store_id?: string
          subtotal?: number
          tax_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoices_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_queue: {
        Row: {
          attempts: number
          channel: string
          created_at: string
          dedupe_key: string | null
          id: string
          last_error: string | null
          payload: NonNullable<Json>
          processing_started_at: string | null
          provider_message_id: string | null
          recipient: string
          scheduled_for: string
          sent_at: string | null
          status: string
          store_id: string
          template_key: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          channel: string
          created_at?: string
          dedupe_key?: string | null
          id?: string
          last_error?: string | null
          payload?: NonNullable<Json>
          processing_started_at?: string | null
          provider_message_id?: string | null
          recipient: string
          scheduled_for?: string
          sent_at?: string | null
          status?: string
          store_id: string
          template_key: string
        }
        Update: {
          attempts?: number
          channel?: string
          created_at?: string
          dedupe_key?: string | null
          id?: string
          last_error?: string | null
          payload?: NonNullable<Json>
          processing_started_at?: string | null
          provider_message_id?: string | null
          recipient?: string
          scheduled_for?: string
          sent_at?: string | null
          status?: string
          store_id?: string
          template_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_queue_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_queue_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      order_checkout_tokens: {
        Row: {
          created_at: string
          expires_at: string
          order_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          order_id: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          order_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_checkout_tokens_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_fulfillment_events: {
        Row: {
          completed_at: string | null
          created_at: string
          event_type: string
          id: string
          order_id: string
          payload: NonNullable<Json>
          status: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          event_type: string
          id?: string
          order_id: string
          payload?: NonNullable<Json>
          status?: string
          store_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          event_type?: string
          id?: string
          order_id?: string
          payload?: NonNullable<Json>
          status?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_fulfillment_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_fulfillment_events_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_fulfillment_events_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          line_total: number
          order_id: string
          product_id: string | null
          product_name: string
          product_snapshot: NonNullable<Json>
          quantity: number
          sku: string | null
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          line_total: number
          order_id: string
          product_id?: string | null
          product_name: string
          product_snapshot?: NonNullable<Json>
          quantity: number
          sku?: string | null
          unit_price: number
        }
        Update: {
          id?: string
          line_total?: number
          order_id?: string
          product_id?: string | null
          product_name?: string
          product_snapshot?: NonNullable<Json>
          quantity?: number
          sku?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "storefront_products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          actor_user_id: string | null
          created_at: string
          id: string
          new_status: string
          note: string | null
          order_id: string
          previous_status: string | null
          store_id: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          id?: string
          new_status: string
          note?: string | null
          order_id: string
          previous_status?: string | null
          store_id: string
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          id?: string
          new_status?: string
          note?: string | null
          order_id?: string
          previous_status?: string | null
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_status_history_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_status_history_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      order_stock_reservations: {
        Row: {
          expires_at: string
          id: string
          order_id: string
          order_item_id: string
          product_id: string
          quantity: number
          reserved_at: string
          settled_at: string | null
          status: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string
          id?: string
          order_id: string
          order_item_id: string
          product_id: string
          quantity: number
          reserved_at?: string
          settled_at?: string | null
          status?: string
          store_id: string
        }
        Update: {
          expires_at?: string
          id?: string
          order_id?: string
          order_item_id?: string
          product_id?: string
          quantity?: number
          reserved_at?: string
          settled_at?: string | null
          status?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_stock_reservations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_stock_reservations_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: true
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_stock_reservations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_stock_reservations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "storefront_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_stock_reservations_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_stock_reservations_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          billing_address: Json | null
          courier_name: string | null
          created_at: string
          currency: string
          customer_email: string
          customer_id: string | null
          customer_note: string | null
          delivered_at: string | null
          discount_total: number
          dispatched_at: string | null
          fulfilment_details: NonNullable<Json>
          fulfilment_method: string
          grand_total: number
          id: string
          order_number: number
          payment_method: string | null
          payment_status: string
          placed_at: string
          shipping_address: Json | null
          shipping_total: number
          status: string
          store_id: string
          subtotal: number
          tax_total: number
          tracking_number: string | null
          tracking_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_address?: Json | null
          courier_name?: string | null
          created_at?: string
          currency?: string
          customer_email: string
          customer_id?: string | null
          customer_note?: string | null
          delivered_at?: string | null
          discount_total?: number
          dispatched_at?: string | null
          fulfilment_details?: NonNullable<Json>
          fulfilment_method?: string
          grand_total?: number
          id?: string
          order_number?: never
          payment_method?: string | null
          payment_status?: string
          placed_at?: string
          shipping_address?: Json | null
          shipping_total?: number
          status?: string
          store_id: string
          subtotal?: number
          tax_total?: number
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
        }
        Update: {
          billing_address?: Json | null
          courier_name?: string | null
          created_at?: string
          currency?: string
          customer_email?: string
          customer_id?: string | null
          customer_note?: string | null
          delivered_at?: string | null
          discount_total?: number
          dispatched_at?: string | null
          fulfilment_details?: NonNullable<Json>
          fulfilment_method?: string
          grand_total?: number
          id?: string
          order_number?: never
          payment_method?: string | null
          payment_status?: string
          placed_at?: string
          shipping_address?: Json | null
          shipping_total?: number
          status?: string
          store_id?: string
          subtotal?: number
          tax_total?: number
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      owner_integration_nonces: {
        Row: {
          created_at: string
          expires_at: string
          integration_name: string
          nonce: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          integration_name: string
          nonce: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          integration_name?: string
          nonce?: string
        }
        Relationships: []
      }
      owner_portal_activity_events: {
        Row: {
          actor_id: string | null
          actor_type: string
          correlation_id: string | null
          created_at: string
          description: string
          event_category: string
          event_type: string
          id: string
          merchant_id: string | null
          outcome: string
          safe_metadata: NonNullable<Json>
          store_id: string | null
          target_id: string | null
          target_type: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_type?: string
          correlation_id?: string | null
          created_at?: string
          description: string
          event_category: string
          event_type: string
          id?: string
          merchant_id?: string | null
          outcome?: string
          safe_metadata?: NonNullable<Json>
          store_id?: string | null
          target_id?: string | null
          target_type: string
        }
        Update: {
          actor_id?: string | null
          actor_type?: string
          correlation_id?: string | null
          created_at?: string
          description?: string
          event_category?: string
          event_type?: string
          id?: string
          merchant_id?: string | null
          outcome?: string
          safe_metadata?: NonNullable<Json>
          store_id?: string | null
          target_id?: string | null
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "owner_portal_activity_events_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "owner_portal_activity_events_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      owner_portal_admin_actions: {
        Row: {
          action: string
          actor_user_id: string
          completed_at: string | null
          created_at: string
          error_code: string | null
          id: string
          new_state: NonNullable<Json>
          outcome: string
          previous_state: NonNullable<Json>
          reason: string
          request_id: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id: string
          completed_at?: string | null
          created_at?: string
          error_code?: string | null
          id?: string
          new_state?: NonNullable<Json>
          outcome?: string
          previous_state?: NonNullable<Json>
          reason: string
          request_id: string
          target_id: string
          target_type: string
        }
        Update: {
          action?: string
          actor_user_id?: string
          completed_at?: string | null
          created_at?: string
          error_code?: string | null
          id?: string
          new_state?: NonNullable<Json>
          outcome?: string
          previous_state?: NonNullable<Json>
          reason?: string
          request_id?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      owner_portal_api_nonces: {
        Row: {
          created_at: string
          expires_at: string
          nonce: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          nonce: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          nonce?: string
        }
        Relationships: []
      }
      payment_provider_connections: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          last_verified_at: string | null
          merchant_reference: string | null
          provider: string
          public_config: NonNullable<Json>
          secret_vault_id: string | null
          status: string
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          last_verified_at?: string | null
          merchant_reference?: string | null
          provider: string
          public_config?: NonNullable<Json>
          secret_vault_id?: string | null
          status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          last_verified_at?: string | null
          merchant_reference?: string | null
          provider?: string
          public_config?: NonNullable<Json>
          secret_vault_id?: string | null
          status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_provider_connections_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_provider_connections_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_transactions: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          order_id: string | null
          provider: string
          provider_payload: NonNullable<Json>
          provider_transaction_id: string | null
          status: string
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          id?: string
          order_id?: string | null
          provider: string
          provider_payload?: NonNullable<Json>
          provider_transaction_id?: string | null
          status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          order_id?: string | null
          provider?: string
          provider_payload?: NonNullable<Json>
          provider_transaction_id?: string | null
          status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_revenue_gates: {
        Row: {
          exceeded_at: string | null
          last_average_monthly_revenue_zar: number
          last_checked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          exceeded_at?: string | null
          last_average_monthly_revenue_zar?: number
          last_checked_at?: string
          user_id: string
        }
        Update: {
          exceeded_at?: string | null
          last_average_monthly_revenue_zar?: number
          last_checked_at?: string
          user_id?: string
        }
        Relationships: []
      }
      plans: {
        Row: {
          advanced_analytics: boolean
          advanced_marketing: boolean
          advanced_theme_customization: boolean
          code: string
          created_at: string
          custom_domain: boolean
          customer_accounts: boolean
          is_active: boolean
          max_bookings: number
          max_digital_products: number
          max_product_images: number
          max_products: number
          max_stores: number
          max_team_members: number
          monthly_price_zar: number
          monthly_revenue_limit_zar: number | null
          name: string
          notifications: NonNullable<Json>
          paystack_live_plan_code: string | null
          paystack_plan_code: string | null
          paystack_test_plan_code: string | null
          professional_email: boolean
          theme_access: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advanced_analytics?: boolean
          advanced_marketing?: boolean
          advanced_theme_customization?: boolean
          code: string
          created_at?: string
          custom_domain?: boolean
          customer_accounts?: boolean
          is_active?: boolean
          max_bookings: number
          max_digital_products: number
          max_product_images: number
          max_products: number
          max_stores: number
          max_team_members: number
          monthly_price_zar: number
          monthly_revenue_limit_zar?: number | null
          name: string
          notifications?: NonNullable<Json>
          paystack_live_plan_code?: string | null
          paystack_plan_code?: string | null
          paystack_test_plan_code?: string | null
          professional_email?: boolean
          theme_access?: string[]
          updated_at?: string
        }
        Update: {
          advanced_analytics?: boolean
          advanced_marketing?: boolean
          advanced_theme_customization?: boolean
          code?: string
          created_at?: string
          custom_domain?: boolean
          customer_accounts?: boolean
          is_active?: boolean
          max_bookings?: number
          max_digital_products?: number
          max_product_images?: number
          max_products?: number
          max_stores?: number
          max_team_members?: number
          monthly_price_zar?: number
          monthly_revenue_limit_zar?: number | null
          name?: string
          notifications?: NonNullable<Json>
          paystack_live_plan_code?: string | null
          paystack_plan_code?: string | null
          paystack_test_plan_code?: string | null
          professional_email?: boolean
          theme_access?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      platform_billing_transactions: {
        Row: {
          access_code: string | null
          amount: number
          authorization_url: string | null
          created_at: string
          currency: string
          id: string
          paid_at: string | null
          period_end: string | null
          period_start: string | null
          plan_code: string
          provider_payload: NonNullable<Json>
          provider_transaction_id: string | null
          reference: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_code?: string | null
          amount: number
          authorization_url?: string | null
          created_at?: string
          currency?: string
          id?: string
          paid_at?: string | null
          period_end?: string | null
          period_start?: string | null
          plan_code: string
          provider_payload?: NonNullable<Json>
          provider_transaction_id?: string | null
          reference: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_code?: string | null
          amount?: number
          authorization_url?: string | null
          created_at?: string
          currency?: string
          id?: string
          paid_at?: string | null
          period_end?: string | null
          period_start?: string | null
          plan_code?: string
          provider_payload?: NonNullable<Json>
          provider_transaction_id?: string | null
          reference?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_billing_transactions_plan_code_fkey"
            columns: ["plan_code"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["code"]
          },
        ]
      }
      platform_subscription_payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          merchant_payment_id: string
          provider: string
          provider_payload: NonNullable<Json>
          provider_transaction_id: string | null
          status: string
          subscription_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          id?: string
          merchant_payment_id?: string
          provider?: string
          provider_payload?: NonNullable<Json>
          provider_transaction_id?: string | null
          status?: string
          subscription_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          merchant_payment_id?: string
          provider?: string
          provider_payload?: NonNullable<Json>
          provider_transaction_id?: string | null
          status?: string
          subscription_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_subscription_payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "store_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_subscription_webhook_events: {
        Row: {
          event_hash: string
          event_name: string
          id: string
          payload: NonNullable<Json>
          processed_at: string | null
          processing_error: string | null
          processing_status: string
          provider: string
          provider_reference: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          event_hash: string
          event_name: string
          id?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          processing_status?: string
          provider: string
          provider_reference?: string | null
          received_at?: string
        }
        Update: {
          event_hash?: string
          event_name?: string
          id?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          processing_status?: string
          provider?: string
          provider_reference?: string | null
          received_at?: string
        }
        Relationships: []
      }
      product_images: {
        Row: {
          alt_text: string | null
          created_at: string
          id: string
          position: number
          product_id: string
          storage_path: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          id?: string
          position?: number
          product_id: string
          storage_path: string
          store_id: string
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          id?: string
          position?: number
          product_id?: string
          storage_path?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_store_fk"
            columns: ["product_id", "store_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id", "store_id"]
          },
          {
            foreignKeyName: "product_images_product_store_fk"
            columns: ["product_id", "store_id"]
            isOneToOne: false
            referencedRelation: "storefront_products"
            referencedColumns: ["id", "store_id"]
          },
          {
            foreignKeyName: "product_images_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_images_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          allow_backorder: boolean
          barcode: string | null
          category: string | null
          compare_at_price: number | null
          cost_price: number | null
          created_at: string
          description: string | null
          digital_asset_path: string | null
          id: string
          inventory_quantity: number
          is_taxable: boolean
          metadata: NonNullable<Json>
          name: string
          price: number
          product_type: string
          sku: string | null
          slug: string
          status: string
          store_id: string
          track_inventory: boolean
          updated_at: string
          weight_grams: number | null
        }
        ComputedFields: never
        Insert: {
          allow_backorder?: boolean
          barcode?: string | null
          category?: string | null
          compare_at_price?: number | null
          cost_price?: number | null
          created_at?: string
          description?: string | null
          digital_asset_path?: string | null
          id?: string
          inventory_quantity?: number
          is_taxable?: boolean
          metadata?: NonNullable<Json>
          name: string
          price?: number
          product_type?: string
          sku?: string | null
          slug: string
          status?: string
          store_id: string
          track_inventory?: boolean
          updated_at?: string
          weight_grams?: number | null
        }
        Update: {
          allow_backorder?: boolean
          barcode?: string | null
          category?: string | null
          compare_at_price?: number | null
          cost_price?: number | null
          created_at?: string
          description?: string | null
          digital_asset_path?: string | null
          id?: string
          inventory_quantity?: number
          is_taxable?: boolean
          metadata?: NonNullable<Json>
          name?: string
          price?: number
          product_type?: string
          sku?: string | null
          slug?: string
          status?: string
          store_id?: string
          track_inventory?: boolean
          updated_at?: string
          weight_grams?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          platform_role: string
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          platform_role?: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          platform_role?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      service_booking_blackouts: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          reason: string | null
          starts_at: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          reason?: string | null
          starts_at: string
          store_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          reason?: string | null
          starts_at?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_booking_blackouts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_booking_blackouts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      service_booking_hours: {
        Row: {
          closes_at: string
          created_at: string
          id: string
          is_active: boolean
          opens_at: string
          slot_interval_minutes: number
          store_id: string
          updated_at: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          closes_at: string
          created_at?: string
          id?: string
          is_active?: boolean
          opens_at: string
          slot_interval_minutes?: number
          store_id: string
          updated_at?: string
          weekday: number
        }
        Update: {
          closes_at?: string
          created_at?: string
          id?: string
          is_active?: boolean
          opens_at?: string
          slot_interval_minutes?: number
          store_id?: string
          updated_at?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "service_booking_hours_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_booking_hours_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      service_bookings: {
        Row: {
          booking_reference: string
          brand_code: string
          cancelled_at: string | null
          created_at: string
          customer_address: string | null
          customer_email: string
          customer_name: string
          customer_note: string | null
          customer_phone: string | null
          ends_at: string
          id: string
          owner_note: string | null
          product_id: string | null
          service_name: string
          starts_at: string
          status: string
          store_id: string
          travel_buffer_minutes: number
          travel_distance_km: number | null
          travel_drive_minutes: number | null
          travel_origin_address: string | null
          travel_required: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_reference: string
          brand_code?: string
          cancelled_at?: string | null
          created_at?: string
          customer_address?: string | null
          customer_email: string
          customer_name: string
          customer_note?: string | null
          customer_phone?: string | null
          ends_at: string
          id?: string
          owner_note?: string | null
          product_id?: string | null
          service_name: string
          starts_at: string
          status?: string
          store_id: string
          travel_buffer_minutes?: number
          travel_distance_km?: number | null
          travel_drive_minutes?: number | null
          travel_origin_address?: string | null
          travel_required?: boolean
          updated_at?: string
        }
        Update: {
          booking_reference?: string
          brand_code?: string
          cancelled_at?: string | null
          created_at?: string
          customer_address?: string | null
          customer_email?: string
          customer_name?: string
          customer_note?: string | null
          customer_phone?: string | null
          ends_at?: string
          id?: string
          owner_note?: string | null
          product_id?: string | null
          service_name?: string
          starts_at?: string
          status?: string
          store_id?: string
          travel_buffer_minutes?: number
          travel_distance_km?: number | null
          travel_drive_minutes?: number | null
          travel_origin_address?: string | null
          travel_required?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_bookings_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_bookings_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "storefront_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_bookings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_bookings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_domains: {
        Row: {
          created_at: string
          domain: string
          id: string
          is_primary: boolean
          ssl_status: string
          store_id: string
          updated_at: string
          verification_status: string
          verification_token: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          domain: string
          id?: string
          is_primary?: boolean
          ssl_status?: string
          store_id: string
          updated_at?: string
          verification_status?: string
          verification_token?: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          domain?: string
          id?: string
          is_primary?: boolean
          ssl_status?: string
          store_id?: string
          updated_at?: string
          verification_status?: string
          verification_token?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_domains_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_domains_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_eft_settings: {
        Row: {
          account_name: string
          account_number: string
          account_type: string
          bank_name: string
          branch_code: string
          enabled: boolean
          payment_instructions: string
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_name?: string
          account_number?: string
          account_type?: string
          bank_name?: string
          branch_code?: string
          enabled?: boolean
          payment_instructions?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          account_name?: string
          account_number?: string
          account_type?: string
          bank_name?: string
          branch_code?: string
          enabled?: boolean
          payment_instructions?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_eft_settings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_eft_settings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_email_provisioning: {
        Row: {
          created_at: string
          id: string
          last_error: string | null
          mailbox_address: string | null
          provider: string | null
          provider_reference: string | null
          status: string
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_error?: string | null
          mailbox_address?: string | null
          provider?: string | null
          provider_reference?: string | null
          status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_error?: string | null
          mailbox_address?: string | null
          provider?: string | null
          provider_reference?: string | null
          status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_email_provisioning_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_email_provisioning_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_enquiries: {
        Row: {
          created_at: string
          customer_email: string
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          id: string
          items: NonNullable<Json>
          message: string | null
          status: string
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_email: string
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          id?: string
          items?: NonNullable<Json>
          message?: string | null
          status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_email?: string
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          id?: string
          items?: NonNullable<Json>
          message?: string | null
          status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_enquiries_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_enquiries_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_enquiries_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_members: {
        Row: {
          id: string
          invited_by: string | null
          joined_at: string
          role: string
          store_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          invited_by?: string | null
          joined_at?: string
          role?: string
          store_id: string
          user_id: string
        }
        Update: {
          id?: string
          invited_by?: string | null
          joined_at?: string
          role?: string
          store_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_members_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_members_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_order_email_events: {
        Row: {
          created_at: string
          event_key: string
          id: string
          last_error: string | null
          order_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_key: string
          id?: string
          last_error?: string | null
          order_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_key?: string
          id?: string
          last_error?: string | null
          order_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_order_email_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      store_payment_secrets: {
        Row: {
          connection_status: string
          created_at: string
          credentials_auth_tag: string
          credentials_ciphertext: string
          credentials_iv: string
          environment: string
          id: string
          last_error: string | null
          last_tested_at: string | null
          provider: string
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          connection_status?: string
          created_at?: string
          credentials_auth_tag: string
          credentials_ciphertext: string
          credentials_iv: string
          environment?: string
          id?: string
          last_error?: string | null
          last_tested_at?: string | null
          provider: string
          store_id: string
          updated_at?: string
        }
        Update: {
          connection_status?: string
          created_at?: string
          credentials_auth_tag?: string
          credentials_ciphertext?: string
          credentials_iv?: string
          environment?: string
          id?: string
          last_error?: string | null
          last_tested_at?: string | null
          provider?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_payment_secrets_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_payment_secrets_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_smtp_settings: {
        Row: {
          connection_status: string
          created_at: string
          from_email: string
          from_name: string
          host: string
          id: string
          last_error: string | null
          last_tested_at: string | null
          password_auth_tag: string
          password_ciphertext: string
          password_iv: string
          port: number
          reply_to: string | null
          secure_mode: string
          store_id: string
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          connection_status?: string
          created_at?: string
          from_email: string
          from_name: string
          host: string
          id?: string
          last_error?: string | null
          last_tested_at?: string | null
          password_auth_tag: string
          password_ciphertext: string
          password_iv: string
          port: number
          reply_to?: string | null
          secure_mode: string
          store_id: string
          updated_at?: string
          username: string
        }
        Update: {
          connection_status?: string
          created_at?: string
          from_email?: string
          from_name?: string
          host?: string
          id?: string
          last_error?: string | null
          last_tested_at?: string | null
          password_auth_tag?: string
          password_ciphertext?: string
          password_iv?: string
          port?: number
          reply_to?: string | null
          secure_mode?: string
          store_id?: string
          updated_at?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_smtp_settings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_smtp_settings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_subscriptions: {
        Row: {
          billing_provider: string | null
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan_code: string
          provider_customer_reference: string | null
          provider_subscription_reference: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          billing_provider?: string | null
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan_code: string
          provider_customer_reference?: string | null
          provider_subscription_reference?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_provider?: string | null
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan_code?: string
          provider_customer_reference?: string | null
          provider_subscription_reference?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_subscriptions_plan_code_fkey"
            columns: ["plan_code"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["code"]
          },
        ]
      }
      store_usage_monthly: {
        Row: {
          bookings_count: number
          digital_products_count: number
          notification_count: number
          period_start: string
          products_count: number
          storage_bytes: number
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bookings_count?: number
          digital_products_count?: number
          notification_count?: number
          period_start: string
          products_count?: number
          storage_bytes?: number
          store_id: string
          updated_at?: string
        }
        Update: {
          bookings_count?: number
          digital_products_count?: number
          notification_count?: number
          period_start?: string
          products_count?: number
          storage_bytes?: number
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_usage_monthly_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_usage_monthly_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      stores: {
        Row: {
          collection_address: string | null
          collection_instructions: string | null
          country_code: string
          created_at: string
          currency: string
          description: string | null
          favicon_url: string | null
          id: string
          industry: string
          logo_url: string | null
          name: string
          owner_user_id: string
          public_business_address: string | null
          public_contact_email: string | null
          public_contact_phone: string | null
          public_whatsapp: string | null
          settings: NonNullable<Json>
          site_type: string
          slug: string
          status: string
          storefront_appearance: NonNullable<Json>
          storefront_theme_id: string
          support_email: string | null
          support_phone: string | null
          timezone: string
          updated_at: string
          website_content: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          collection_address?: string | null
          collection_instructions?: string | null
          country_code?: string
          created_at?: string
          currency?: string
          description?: string | null
          favicon_url?: string | null
          id?: string
          industry?: string
          logo_url?: string | null
          name: string
          owner_user_id: string
          public_business_address?: string | null
          public_contact_email?: string | null
          public_contact_phone?: string | null
          public_whatsapp?: string | null
          settings?: NonNullable<Json>
          site_type?: string
          slug: string
          status?: string
          storefront_appearance?: NonNullable<Json>
          storefront_theme_id?: string
          support_email?: string | null
          support_phone?: string | null
          timezone?: string
          updated_at?: string
          website_content?: NonNullable<Json>
        }
        Update: {
          collection_address?: string | null
          collection_instructions?: string | null
          country_code?: string
          created_at?: string
          currency?: string
          description?: string | null
          favicon_url?: string | null
          id?: string
          industry?: string
          logo_url?: string | null
          name?: string
          owner_user_id?: string
          public_business_address?: string | null
          public_contact_email?: string | null
          public_contact_phone?: string | null
          public_whatsapp?: string | null
          settings?: NonNullable<Json>
          site_type?: string
          slug?: string
          status?: string
          storefront_appearance?: NonNullable<Json>
          storefront_theme_id?: string
          support_email?: string | null
          support_phone?: string | null
          timezone?: string
          updated_at?: string
          website_content?: NonNullable<Json>
        }
        Relationships: []
      }
      website_analytics_events: {
        Row: {
          campaign: string | null
          city: string | null
          country_code: string | null
          created_at: string
          device_class: string | null
          event_id: string
          event_type: string
          id: number
          medium: string | null
          page_path: string
          page_title: string | null
          property_id: string | null
          referrer_host: string | null
          region: string | null
          service_key: string | null
          session_id: string
          source: string | null
          utm_content: string | null
          utm_term: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          campaign?: string | null
          city?: string | null
          country_code?: string | null
          created_at?: string
          device_class?: string | null
          event_id: string
          event_type: string
          id?: never
          medium?: string | null
          page_path: string
          page_title?: string | null
          property_id?: string | null
          referrer_host?: string | null
          region?: string | null
          service_key?: string | null
          session_id: string
          source?: string | null
          utm_content?: string | null
          utm_term?: string | null
          visitor_id: string
        }
        Update: {
          campaign?: string | null
          city?: string | null
          country_code?: string | null
          created_at?: string
          device_class?: string | null
          event_id?: string
          event_type?: string
          id?: never
          medium?: string | null
          page_path?: string
          page_title?: string | null
          property_id?: string | null
          referrer_host?: string | null
          region?: string | null
          service_key?: string | null
          session_id?: string
          source?: string | null
          utm_content?: string | null
          utm_term?: string | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_analytics_events_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "analytics_properties"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      owner_portal_store_product_counts: {
        Row: {
          product_count: number | null
          store_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_collection_products: {
        Row: {
          collection_id: string | null
          position: number | null
          product_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "collection_products_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_products_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "storefront_collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "storefront_products"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_collections: {
        Row: {
          description: string | null
          id: string | null
          name: string | null
          position: number | null
          slug: string | null
          store_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "collections_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collections_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_eft_settings: {
        Row: {
          account_name: string | null
          account_number: string | null
          account_type: string | null
          bank_name: string | null
          branch_code: string | null
          payment_instructions: string | null
          store_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "store_eft_settings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_eft_settings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_product_images: {
        Row: {
          alt_text: string | null
          id: string | null
          position: number | null
          product_id: string | null
          storage_path: string | null
          store_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "product_images_product_store_fk"
            columns: ["product_id", "store_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id", "store_id"]
          },
          {
            foreignKeyName: "product_images_product_store_fk"
            columns: ["product_id", "store_id"]
            isOneToOne: false
            referencedRelation: "storefront_products"
            referencedColumns: ["id", "store_id"]
          },
          {
            foreignKeyName: "product_images_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_images_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_products: {
        Row: {
          category: string | null
          compare_at_price: number | null
          description: string | null
          id: string | null
          is_taxable: boolean | null
          name: string | null
          price: number | null
          product_type: string | null
          seo: Json | null
          slug: string | null
          store_id: string | null
          weight_grams: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "storefront_stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_shipping_settings: {
        Row: {
          delivery_name: string | null
          enabled: boolean | null
          fee: number | null
          free_threshold: number | null
          method: string | null
          notes: string | null
          store_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      storefront_stores: {
        Row: {
          collection_address: string | null
          collection_instructions: string | null
          contact_email: string | null
          contact_phone: string | null
          country_code: string | null
          currency: string | null
          description: string | null
          favicon_url: string | null
          id: string | null
          industry: string | null
          logo_url: string | null
          name: string | null
          public_business_address: string | null
          public_whatsapp: string | null
          seo: Json | null
          site_type: string | null
          slug: string | null
          storefront_appearance: Json | null
          storefront_theme_id: string | null
          website_content: Json | null
        }
        ComputedFields: never
        Insert: {
          collection_address?: string | null
          collection_instructions?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          country_code?: string | null
          currency?: string | null
          description?: string | null
          favicon_url?: string | null
          id?: string | null
          industry?: string | null
          logo_url?: string | null
          name?: string | null
          public_business_address?: string | null
          public_whatsapp?: string | null
          seo?: never
          site_type?: string | null
          slug?: string | null
          storefront_appearance?: Json | null
          storefront_theme_id?: string | null
          website_content?: Json | null
        }
        Update: {
          collection_address?: string | null
          collection_instructions?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          country_code?: string | null
          currency?: string | null
          description?: string | null
          favicon_url?: string | null
          id?: string | null
          industry?: string | null
          logo_url?: string | null
          name?: string | null
          public_business_address?: string | null
          public_whatsapp?: string | null
          seo?: never
          site_type?: string | null
          slug?: string | null
          storefront_appearance?: Json | null
          storefront_theme_id?: string | null
          website_content?: Json | null
        }
        Relationships: []
      }
    }
    Functions: {
      claim_demo_store_after_email_verification: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      claim_deployment_approval: {
        Args: {
          p_commit_sha: string
          p_project_slug: string
          p_request_id: string
          p_vercel_project_id: string
        }
        Returns: {
          approval_id: string
          commit_sha: string
          project_slug: string
          result: string
          target_environment: string
          vercel_project_id: string
        }[]
      }
      claim_store_order_email_event: {
        Args: { p_event_key: string; p_order_id: string }
        Returns: boolean
      }
      confirm_manual_eft_payment: {
        Args: { p_order_id: string }
        Returns: {
          order_id: string
          payment_status: string
          status: string
        }[]
      }
      confirm_payfast_payment: {
        Args: {
          p_amount: number
          p_payload: Json
          p_provider_transaction_id: string
          p_transaction_id: string
        }
        Returns: boolean
      }
      confirm_platform_subscription_ikhokha: {
        Args: {
          p_amount: number
          p_payload?: Json
          p_payment_id: string
          p_provider_transaction_id: string
        }
        Returns: boolean
      }
      confirm_platform_subscription_payfast: {
        Args: {
          p_amount: number
          p_payload: Json
          p_payment_id: string
          p_provider_transaction_id: string
        }
        Returns: boolean
      }
      confirm_platform_subscription_paystack: {
        Args: {
          p_amount: number
          p_customer_reference?: string
          p_payload?: Json
          p_payment_id: string
          p_period_end?: string
          p_provider_transaction_id: string
          p_subscription_reference?: string
        }
        Returns: boolean
      }
      confirm_store_delivery_quote: {
        Args: {
          p_delivery_fee: number
          p_order_id: string
          p_payment_method: string
          p_store_id: string
        }
        Returns: {
          grand_total: number
          order_id: string
          order_number: number
          payment_method: string
          shipping_total: number
        }[]
      }
      confirm_store_eft_payment: {
        Args: { p_order_id: string; p_payment_reference: string; p_note?: string | null }
        Returns: boolean
      }
      confirm_store_offline_order_payment: {
        Args: { p_order_id: string }
        Returns: {
          order_id: string
          payment_status: string
          status: string
        }[]
      }
      consume_demo_login_attempt: {
        Args: { p_identity_hash: string }
        Returns: boolean
      }
      consume_deployment_otp: {
        Args: {
          p_candidate_hash: string
          p_request_id: string
          p_user_id: string
        }
        Returns: {
          approval_id: string
          approved_at: string
          commit_sha: string
          project_slug: string
          result: string
          target_environment: string
        }[]
      }
      consume_elevate_session_bridge: {
        Args: { p_code_hash: string }
        Returns: {
          access_token: string
          refresh_token: string
          user_id: string
        }[]
      }
      create_demo_preview_token: {
        Args: {
          p_created_by: string
          p_expires_at: string
          p_store_id: string
          p_token_hash: string
        }
        Returns: undefined
      }
      create_demo_store: {
        Args: {
          p_description?: string
          p_name: string
          p_slug: string
          p_support_email?: string
        }
        Returns: {
          collection_address: string | null
          collection_instructions: string | null
          country_code: string
          created_at: string
          currency: string
          description: string | null
          favicon_url: string | null
          id: string
          industry: string
          logo_url: string | null
          name: string
          owner_user_id: string
          public_business_address: string | null
          public_contact_email: string | null
          public_contact_phone: string | null
          public_whatsapp: string | null
          settings: NonNullable<Json>
          site_type: string
          slug: string
          status: string
          storefront_appearance: NonNullable<Json>
          storefront_theme_id: string
          support_email: string | null
          support_phone: string | null
          timezone: string
          updated_at: string
          website_content: NonNullable<Json>
        }
        SetofOptions: {
          from: "*"
          to: "stores"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_public_service_booking:
        | {
            Args: {
              p_brand_code: string
              p_customer_email: string
              p_customer_name: string
              p_customer_note?: string
              p_customer_phone: string
              p_service_product_id: string
              p_start_at: string
              p_store_slug: string
            }
            Returns: {
              booking_id: string
              booking_reference: string
              booking_status: string
            }[]
          }
        | {
            Args: {
              p_brand_code: string
              p_customer_address: string
              p_customer_email: string
              p_customer_name: string
              p_customer_note: string
              p_customer_phone: string
              p_service_product_id: string
              p_start_at: string
              p_store_slug: string
              p_travel_distance_km: number
              p_travel_drive_minutes: number
            }
            Returns: {
              booking_id: string
              booking_reference: string
              booking_status: string
            }[]
          }
      create_store_for_current_user: {
        Args: {
          store_description?: string
          store_name: string
          store_slug: string
        }
        Returns: {
          collection_address: string | null
          collection_instructions: string | null
          country_code: string
          created_at: string
          currency: string
          description: string | null
          favicon_url: string | null
          id: string
          industry: string
          logo_url: string | null
          name: string
          owner_user_id: string
          public_business_address: string | null
          public_contact_email: string | null
          public_contact_phone: string | null
          public_whatsapp: string | null
          settings: NonNullable<Json>
          site_type: string
          slug: string
          status: string
          storefront_appearance: NonNullable<Json>
          storefront_theme_id: string
          support_email: string | null
          support_phone: string | null
          timezone: string
          updated_at: string
          website_content: NonNullable<Json>
        }
        SetofOptions: {
          from: "*"
          to: "stores"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_storefront_order: {
        Args: {
          p_billing_address?: Json
          p_customer: Json
          p_customer_note?: string
          p_items: Json
          p_shipping_address?: Json
          p_store_slug: string
        }
        Returns: Json
      }
      current_store_owner_plan: {
        Args: { p_store_id: string }
        Returns: string
      }
      dispatch_paid_order_fulfillment_events: {
        Args: { p_batch_size?: number }
        Returns: number
      }
      expire_stale_payfast_reservations: {
        Args: { p_cutoff?: string }
        Returns: number
      }
      fail_payfast_payment: {
        Args: { p_provider_payload: Json; p_transaction_id: string }
        Returns: boolean
      }
      fail_platform_subscription_payfast: {
        Args: { p_payload: Json; p_payment_id: string }
        Returns: boolean
      }
      fail_platform_subscription_paystack: {
        Args: { p_payload?: Json; p_payment_id: string }
        Returns: boolean
      }
      find_platform_user_id_by_email: {
        Args: { p_email: string }
        Returns: string
      }
      get_my_plan_revenue_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          average_monthly_revenue_zar: number
          exceeded_at: string
          grace_ends_at: string
          plan_code: string
          revenue_limit_zar: number
          upgrade_required: boolean
        }[]
      }
      get_public_service_booking_origin: {
        Args: { p_store_slug: string }
        Returns: {
          enabled: boolean
          origin_address: string
          origin_label: string
        }[]
      }
      get_public_service_booking_slots: {
        Args: {
          p_date: string
          p_service_product_id: string
          p_store_slug: string
        }
        Returns: {
          slot_end: string
          slot_start: string
        }[]
      }
      get_store_payment_secret: {
        Args: { p_provider: string; p_store_id: string }
        Returns: {
          connection_status: string
          credentials_auth_tag: string
          credentials_ciphertext: string
          credentials_iv: string
          environment: string
          last_tested_at: string
        }[]
      }
      get_store_smtp_settings: {
        Args: { p_store_id: string }
        Returns: {
          connection_status: string
          from_email: string
          from_name: string
          host: string
          last_tested_at: string
          password_auth_tag: string
          password_ciphertext: string
          password_iv: string
          port: number
          reply_to: string
          secure_mode: string
          username: string
        }[]
      }
      get_storefront_order_confirmation: {
        Args: { p_order_id: string; p_store_slug: string }
        Returns: Json
      }
      get_storefront_plan: { Args: { p_store_slug: string }; Returns: string }
      get_storefront_shipping_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          delivery_name: string
          enabled: boolean
          fee: number
          free_threshold: number
          method: string
          notes: string
          store_id: string
        }[]
      }
      get_website_analytics_report: { Args: { p_since: string }; Returns: Json }
      is_elevate_prospect_domain_verified: {
        Args: { p_domain: string; p_owner_user_id: string }
        Returns: boolean
      }
      is_store_manager: { Args: { target_store_id: string }; Returns: boolean }
      is_store_member: { Args: { target_store_id: string }; Returns: boolean }
      list_demo_stores: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          demo_status: string
          demo_user_id: string
          name: string
          slug: string
          store_id: string
          store_status: string
        }[]
      }
      owner_portal_change_subscription: {
        Args: {
          p_actor_user_id: string
          p_cancel_at_period_end: boolean
          p_nonce: string
          p_plan_code: string
          p_reason: string
          p_request_id: string
          p_status: string
          p_subscription_id: string
        }
        Returns: Json
      }
      owner_portal_merchant_page: {
        Args: {
          p_merchant_id?: string
          p_page?: number
          p_page_size?: number
          p_plan?: string
          p_search?: string
          p_status?: string
        }
        Returns: Json
      }
      owner_portal_operational_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      owner_portal_revenue_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      place_storefront_order: {
        Args: {
          p_customer: Json
          p_customer_note?: string
          p_items: Json
          p_shipping_address?: Json
          p_store_slug: string
        }
        Returns: {
          grand_total: number
          order_id: string
          order_number: number
          shipping_total: number
          subtotal: number
        }[]
      }
      place_storefront_order_v2: {
        Args: {
          p_customer: Json
          p_customer_note?: string
          p_fulfilment_method?: string
          p_items: Json
          p_payment_method?: string
          p_shipping_address?: Json
          p_store_slug: string
        }
        Returns: {
          grand_total: number
          order_id: string
          order_number: number
          shipping_total: number
        }[]
      }
      place_storefront_order_with_checkout_token: {
        Args: {
          p_customer: Json
          p_customer_note: string
          p_items: Json
          p_shipping_address: Json
          p_store_slug: string
          p_token_hash: string
        }
        Returns: {
          grand_total: number
          order_id: string
          order_number: number
          shipping_total: number
          subtotal: number
        }[]
      }
      process_expired_platform_subscriptions: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      process_my_trial_expiry: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      provision_elevate_prospect_store: {
        Args: { p_auth_user_id: string; p_conversion_id: string }
        Returns: Json
      }
      record_property_analytics_event: {
        Args: { p_event: Json }
        Returns: boolean
      }
      record_storefront_eft_order: {
        Args: { p_order_id: string; p_store_slug: string }
        Returns: boolean
      }
      record_website_analytics_event: { Args: { p_event: Json }; Returns: Json }
      register_demo_username: {
        Args: {
          p_auth_email: string
          p_created_by: string
          p_store_id: string
          p_user_id: string
          p_username: string
        }
        Returns: undefined
      }
      resolve_demo_preview_token: {
        Args: { p_token_hash: string }
        Returns: string
      }
      resolve_demo_username: { Args: { p_username: string }; Returns: string }
      resolve_store_domain: { Args: { p_domain: string }; Returns: string }
      revoke_demo_preview_tokens: {
        Args: { p_revoked_by: string; p_store_id: string }
        Returns: number
      }
      save_store_payment_secret: {
        Args: {
          p_ciphertext: string
          p_environment: string
          p_iv: string
          p_provider: string
          p_store_id: string
          p_tag: string
        }
        Returns: undefined
      }
      save_store_smtp_settings: {
        Args: {
          p_from_email: string
          p_from_name: string
          p_host: string
          p_password_auth_tag: string
          p_password_ciphertext: string
          p_password_iv: string
          p_port: number
          p_reply_to: string
          p_secure_mode: string
          p_store_id: string
          p_username: string
        }
        Returns: undefined
      }
      set_demo_store_status: {
        Args: { p_status: string; p_store_id: string }
        Returns: {
          created_at: string
          created_by: string
          demo_user_id: string | null
          notes: string | null
          status: string
          store_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "demo_store_registry"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      submit_storefront_enquiry: {
        Args: {
          p_customer: Json
          p_items: Json
          p_message?: string
          p_store_slug: string
        }
        Returns: {
          enquiry_id: string
        }[]
      }
      sync_hub_store_analytics_property: {
        Args: { p_store_id: string }
        Returns: undefined
      }
      update_store_order_fulfillment: {
        Args: {
          p_courier_name?: string
          p_order_id: string
          p_status: string
          p_tracking_number?: string
          p_tracking_url?: string
        }
        Returns: {
          courier_name: string
          delivered_at: string
          dispatched_at: string
          order_id: string
          status: string
          tracking_number: string
          tracking_url: string
        }[]
      }
      update_store_payment_test_status: {
        Args: {
          p_error?: string
          p_provider: string
          p_status: string
          p_store_id: string
        }
        Returns: undefined
      }
      update_store_smtp_test_status: {
        Args: { p_error?: string; p_status: string; p_store_id: string }
        Returns: undefined
      }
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
