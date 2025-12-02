export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          company_name: string | null
          phone: string | null
          role: 'owner' | 'admin' | 'dispatcher' | 'driver'
          avatar_url: string | null
          onboarding_completed: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          company_name?: string | null
          phone?: string | null
          role?: 'owner' | 'admin' | 'dispatcher' | 'driver'
          avatar_url?: string | null
          onboarding_completed?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          company_name?: string | null
          phone?: string | null
          role?: 'owner' | 'admin' | 'dispatcher' | 'driver'
          avatar_url?: string | null
          onboarding_completed?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      teams: {
        Row: {
          id: string
          name: string
          owner_id: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          owner_id: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          owner_id?: string
          created_at?: string
          updated_at?: string
        }
      }
      team_members: {
        Row: {
          id: string
          team_id: string
          user_id: string
          role: 'owner' | 'admin' | 'dispatcher' | 'driver'
          created_at: string
        }
        Insert: {
          id?: string
          team_id: string
          user_id: string
          role?: 'owner' | 'admin' | 'dispatcher' | 'driver'
          created_at?: string
        }
        Update: {
          id?: string
          team_id?: string
          user_id?: string
          role?: 'owner' | 'admin' | 'dispatcher' | 'driver'
          created_at?: string
        }
      }
      trucks: {
        Row: {
          id: string
          team_id: string
          name: string
          make: string | null
          model: string | null
          year: number | null
          vin: string | null
          license_plate: string | null
          status: 'active' | 'inactive' | 'maintenance'
          current_driver_id: string | null
          fuel_type: 'diesel' | 'gas' | 'electric' | 'hybrid'
          tank_capacity: number | null
          mpg_rating: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          team_id: string
          name: string
          make?: string | null
          model?: string | null
          year?: number | null
          vin?: string | null
          license_plate?: string | null
          status?: 'active' | 'inactive' | 'maintenance'
          current_driver_id?: string | null
          fuel_type?: 'diesel' | 'gas' | 'electric' | 'hybrid'
          tank_capacity?: number | null
          mpg_rating?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          team_id?: string
          name?: string
          make?: string | null
          model?: string | null
          year?: number | null
          vin?: string | null
          license_plate?: string | null
          status?: 'active' | 'inactive' | 'maintenance'
          current_driver_id?: string | null
          fuel_type?: 'diesel' | 'gas' | 'electric' | 'hybrid'
          tank_capacity?: number | null
          mpg_rating?: number | null
          created_at?: string
          updated_at?: string
        }
      }
      loads: {
        Row: {
          id: string
          team_id: string
          truck_id: string | null
          driver_id: string | null
          status: 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'cancelled'
          pickup_location: string
          pickup_lat: number | null
          pickup_lng: number | null
          pickup_date: string | null
          delivery_location: string
          delivery_lat: number | null
          delivery_lng: number | null
          delivery_date: string | null
          weight: number | null
          rate: number | null
          distance_miles: number | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          team_id: string
          truck_id?: string | null
          driver_id?: string | null
          status?: 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'cancelled'
          pickup_location: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          pickup_date?: string | null
          delivery_location: string
          delivery_lat?: number | null
          delivery_lng?: number | null
          delivery_date?: string | null
          weight?: number | null
          rate?: number | null
          distance_miles?: number | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          team_id?: string
          truck_id?: string | null
          driver_id?: string | null
          status?: 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'cancelled'
          pickup_location?: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          pickup_date?: string | null
          delivery_location?: string
          delivery_lat?: number | null
          delivery_lng?: number | null
          delivery_date?: string | null
          weight?: number | null
          rate?: number | null
          distance_miles?: number | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      fuel_logs: {
        Row: {
          id: string
          truck_id: string
          driver_id: string | null
          team_id: string
          gallons: number
          price_per_gallon: number
          total_cost: number
          odometer: number | null
          location: string | null
          fuel_type: string | null
          logged_at: string
          created_at: string
        }
        Insert: {
          id?: string
          truck_id: string
          driver_id?: string | null
          team_id: string
          gallons: number
          price_per_gallon: number
          total_cost: number
          odometer?: number | null
          location?: string | null
          fuel_type?: string | null
          logged_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          truck_id?: string
          driver_id?: string | null
          team_id?: string
          gallons?: number
          price_per_gallon?: number
          total_cost?: number
          odometer?: number | null
          location?: string | null
          fuel_type?: string | null
          logged_at?: string
          created_at?: string
        }
      }
      trips: {
        Row: {
          id: string
          team_id: string
          truck_id: string
          driver_id: string | null
          load_id: string | null
          start_location: string
          start_lat: number | null
          start_lng: number | null
          end_location: string | null
          end_lat: number | null
          end_lng: number | null
          start_odometer: number | null
          end_odometer: number | null
          distance_miles: number | null
          status: 'active' | 'completed' | 'cancelled'
          started_at: string
          completed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          team_id: string
          truck_id: string
          driver_id?: string | null
          load_id?: string | null
          start_location: string
          start_lat?: number | null
          start_lng?: number | null
          end_location?: string | null
          end_lat?: number | null
          end_lng?: number | null
          start_odometer?: number | null
          end_odometer?: number | null
          distance_miles?: number | null
          status?: 'active' | 'completed' | 'cancelled'
          started_at?: string
          completed_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          team_id?: string
          truck_id?: string
          driver_id?: string | null
          load_id?: string | null
          start_location?: string
          start_lat?: number | null
          start_lng?: number | null
          end_location?: string | null
          end_lat?: number | null
          end_lng?: number | null
          start_odometer?: number | null
          end_odometer?: number | null
          distance_miles?: number | null
          status?: 'active' | 'completed' | 'cancelled'
          started_at?: string
          completed_at?: string | null
          created_at?: string
        }
      }
      user_settings: {
        Row: {
          id: string
          user_id: string
          theme: 'light' | 'dark' | 'system'
          notifications_enabled: boolean
          email_notifications: boolean
          default_fuel_type: string | null
          distance_unit: 'miles' | 'km'
          currency: string
          timezone: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          theme?: 'light' | 'dark' | 'system'
          notifications_enabled?: boolean
          email_notifications?: boolean
          default_fuel_type?: string | null
          distance_unit?: 'miles' | 'km'
          currency?: string
          timezone?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          theme?: 'light' | 'dark' | 'system'
          notifications_enabled?: boolean
          email_notifications?: boolean
          default_fuel_type?: string | null
          distance_unit?: 'miles' | 'km'
          currency?: string
          timezone?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      user_role: 'owner' | 'admin' | 'dispatcher' | 'driver'
      truck_status: 'active' | 'inactive' | 'maintenance'
      load_status: 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'cancelled'
      fuel_type: 'diesel' | 'gas' | 'electric' | 'hybrid'
      trip_status: 'active' | 'completed' | 'cancelled'
      theme_preference: 'light' | 'dark' | 'system'
      distance_unit: 'miles' | 'km'
    }
  }
}
