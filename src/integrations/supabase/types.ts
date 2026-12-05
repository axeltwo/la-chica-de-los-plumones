export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          role: 'admin' | 'vendedor'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          role?: 'admin' | 'vendedor'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          role?: 'admin' | 'vendedor'
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      business_settings: {
        Row: {
          id: string
          name: string
          address: string | null
          phone: string | null
          email: string | null
          cuit: string | null
          logo_url: string | null
          currency: string
          currency_symbol: string
          low_stock_threshold: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          address?: string | null
          phone?: string | null
          email?: string | null
          cuit?: string | null
          logo_url?: string | null
          currency?: string
          currency_symbol?: string
          low_stock_threshold?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          address?: string | null
          phone?: string | null
          email?: string | null
          cuit?: string | null
          logo_url?: string | null
          currency?: string
          currency_symbol?: string
          low_stock_threshold?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          id: string
          name: string
          description: string | null
          color: string | null
          icon: string | null
          is_active: boolean
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          color?: string | null
          icon?: string | null
          is_active?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          color?: string | null
          icon?: string | null
          is_active?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      brands: {
        Row: {
          id: string
          name: string
          description: string | null
          logo_url: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          logo_url?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          logo_url?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      suppliers: {
        Row: {
          id: string
          name: string
          contact_name: string | null
          email: string | null
          phone: string | null
          address: string | null
          cuit: string | null
          notes: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          contact_name?: string | null
          email?: string | null
          phone?: string | null
          address?: string | null
          cuit?: string | null
          notes?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          contact_name?: string | null
          email?: string | null
          phone?: string | null
          address?: string | null
          cuit?: string | null
          notes?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          id: string
          sku: string
          barcode: string | null
          name: string
          description: string | null
          category_id: string | null
          brand_id: string | null
          cost_price: number
          sale_price: number
          wholesale_price: number | null
          stock: number
          min_stock: number
          max_stock: number | null
          unit: string
          image_url: string | null
          is_active: boolean
          track_stock: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          sku: string
          barcode?: string | null
          name: string
          description?: string | null
          category_id?: string | null
          brand_id?: string | null
          cost_price: number
          sale_price: number
          wholesale_price?: number | null
          stock?: number
          min_stock?: number
          max_stock?: number | null
          unit?: string
          image_url?: string | null
          is_active?: boolean
          track_stock?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          sku?: string
          barcode?: string | null
          name?: string
          description?: string | null
          category_id?: string | null
          brand_id?: string | null
          cost_price?: number
          sale_price?: number
          wholesale_price?: number | null
          stock?: number
          min_stock?: number
          max_stock?: number | null
          unit?: string
          image_url?: string | null
          is_active?: boolean
          track_stock?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          }
        ]
      }
      product_cost_history: {
        Row: {
          id: string
          product_id: string
          cost_price: number
          changed_at: string
          changed_by: string | null
          reason: string | null
        }
        Insert: {
          id?: string
          product_id: string
          cost_price: number
          changed_at?: string
          changed_by?: string | null
          reason?: string | null
        }
        Update: {
          id?: string
          product_id?: string
          cost_price?: number
          changed_at?: string
          changed_by?: string | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_cost_history_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          }
        ]
      }
      payment_methods: {
        Row: {
          id: string
          name: string
          description: string | null
          is_active: boolean
          requires_reference: boolean
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          is_active?: boolean
          requires_reference?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          is_active?: boolean
          requires_reference?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      sales: {
        Row: {
          id: string
          sale_number: string
          user_id: string
          customer_name: string | null
          customer_document: string | null
          subtotal: number
          discount: number
          tax: number
          total: number
          payment_method_id: string
          payment_reference: string | null
          status: 'completed' | 'cancelled' | 'pending'
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          sale_number: string
          user_id: string
          customer_name?: string | null
          customer_document?: string | null
          subtotal: number
          discount?: number
          tax?: number
          total: number
          payment_method_id: string
          payment_reference?: string | null
          status?: 'completed' | 'cancelled' | 'pending'
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          sale_number?: string
          user_id?: string
          customer_name?: string | null
          customer_document?: string | null
          subtotal?: number
          discount?: number
          tax?: number
          total?: number
          payment_method_id?: string
          payment_reference?: string | null
          status?: 'completed' | 'cancelled' | 'pending'
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          }
        ]
      }
      sale_items: {
        Row: {
          id: string
          sale_id: string
          product_id: string
          quantity: number
          unit_price: number
          cost_price: number
          discount: number
          total: number
          created_at: string
        }
        Insert: {
          id?: string
          sale_id: string
          product_id: string
          quantity: number
          unit_price: number
          cost_price: number
          discount?: number
          total: number
          created_at?: string
        }
        Update: {
          id?: string
          sale_id?: string
          product_id?: string
          quantity?: number
          unit_price?: number
          cost_price?: number
          discount?: number
          total?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          }
        ]
      }
      purchases: {
        Row: {
          id: string
          purchase_number: string
          supplier_id: string
          user_id: string
          subtotal: number
          discount: number
          tax: number
          total: number
          payment_method_id: string
          payment_reference: string | null
          status: 'pending' | 'received' | 'cancelled'
          expected_date: string | null
          received_date: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          purchase_number: string
          supplier_id: string
          user_id: string
          subtotal: number
          discount?: number
          tax?: number
          total: number
          payment_method_id: string
          payment_reference?: string | null
          status?: 'pending' | 'received' | 'cancelled'
          expected_date?: string | null
          received_date?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          purchase_number?: string
          supplier_id?: string
          user_id?: string
          subtotal?: number
          discount?: number
          tax?: number
          total?: number
          payment_method_id?: string
          payment_reference?: string | null
          status?: 'pending' | 'received' | 'cancelled'
          expected_date?: string | null
          received_date?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchases_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          }
        ]
      }
      purchase_items: {
        Row: {
          id: string
          purchase_id: string
          product_id: string
          quantity: number
          unit_cost: number
          discount: number
          total: number
          created_at: string
        }
        Insert: {
          id?: string
          purchase_id: string
          product_id: string
          quantity: number
          unit_cost: number
          discount?: number
          total: number
          created_at?: string
        }
        Update: {
          id?: string
          purchase_id?: string
          product_id?: string
          quantity?: number
          unit_cost?: number
          discount?: number
          total?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_items_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          }
        ]
      }
      stock_movements: {
        Row: {
          id: string
          product_id: string
          type: 'entry' | 'exit' | 'sale' | 'purchase' | 'return' | 'adjustment'
          quantity: number
          previous_stock: number
          new_stock: number
          unit_cost: number | null
          reference_type: string | null
          reference_id: string | null
          user_id: string | null
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          product_id: string
          type: 'entry' | 'exit' | 'sale' | 'purchase' | 'return' | 'adjustment'
          quantity: number
          previous_stock: number
          new_stock: number
          unit_cost?: number | null
          reference_type?: string | null
          reference_id?: string | null
          user_id?: string | null
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          product_id?: string
          type?: 'entry' | 'exit' | 'sale' | 'purchase' | 'return' | 'adjustment'
          quantity?: number
          previous_stock?: number
          new_stock?: number
          unit_cost?: number | null
          reference_type?: string | null
          reference_id?: string | null
          user_id?: string | null
          notes?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      products_with_details: {
        Row: {
          id: string
          sku: string
          barcode: string | null
          name: string
          description: string | null
          category_id: string | null
          brand_id: string | null
          cost_price: number
          sale_price: number
          wholesale_price: number | null
          stock: number
          min_stock: number
          max_stock: number | null
          unit: string
          image_url: string | null
          is_active: boolean
          track_stock: boolean
          created_at: string
          updated_at: string
          category_name: string | null
          category_color: string | null
          brand_name: string | null
          stock_status: 'ok' | 'low' | 'out'
        }
        Relationships: []
      }
      sales_summary: {
        Row: {
          id: string
          sale_number: string
          user_id: string
          user_name: string | null
          customer_name: string | null
          subtotal: number
          discount: number
          tax: number
          total: number
          payment_method_name: string
          status: string
          created_at: string
          items_count: number
        }
        Relationships: []
      }
      purchases_summary: {
        Row: {
          id: string
          purchase_number: string
          supplier_name: string
          user_name: string | null
          subtotal: number
          discount: number
          tax: number
          total: number
          status: string
          created_at: string
          items_count: number
        }
        Relationships: []
      }
      daily_sales: {
        Row: {
          date: string
          sales_count: number
          total_sales: number
          total_profit: number
          items_sold: number
        }
        Relationships: []
      }
      top_products: {
        Row: {
          product_id: string
          product_name: string
          product_sku: string
          total_quantity: number
          total_revenue: number
          total_profit: number
        }
        Relationships: []
      }
    }
    Functions: {
      create_sale: {
        Args: {
          p_sale_number: string
          p_user_id: string
          p_customer_name: string | null
          p_customer_document: string | null
          p_items: Json
          p_payment_method_id: string
          p_payment_reference: string | null
          p_discount: number
          p_tax: number
          p_notes: string | null
        }
        Returns: string
      }
      create_purchase: {
        Args: {
          p_purchase_number: string
          p_supplier_id: string
          p_user_id: string
          p_items: Json
          p_payment_method_id: string
          p_payment_reference: string | null
          p_discount: number
          p_tax: number
          p_notes: string | null
          p_expected_date: string | null
        }
        Returns: string
      }
      receive_purchase: {
        Args: {
          p_purchase_id: string
          p_user_id: string
        }
        Returns: boolean
      }
      adjust_stock: {
        Args: {
          p_product_id: string
          p_quantity: number
          p_type: 'entry' | 'exit' | 'adjustment' | 'return'
          p_user_id: string
          p_notes: string | null
          p_unit_cost: number | null
          p_reference_type: string | null
          p_reference_id: string | null
        }
        Returns: boolean
      }
      get_next_sale_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_next_purchase_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_dashboard_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_sales_report: {
        Args: {
          p_start_date: string
          p_end_date: string
        }
        Returns: Json
      }
      get_top_products: {
        Args: {
          p_start_date: string
          p_end_date: string
          p_limit: number
        }
        Returns: Json
      }
    }
    Enums: {
      user_role: 'admin' | 'vendedor'
      sale_status: 'completed' | 'cancelled' | 'pending'
      purchase_status: 'pending' | 'received' | 'cancelled'
      stock_movement_type: 'entry' | 'exit' | 'sale' | 'purchase' | 'return' | 'adjustment'
    }
    CompositeTypes: {
      sale_item_input: {
        product_id: string
        quantity: number
        unit_price: number
        discount: number
      }
      purchase_item_input: {
        product_id: string
        quantity: number
        unit_cost: number
        discount: number
      }
    }
  }
}