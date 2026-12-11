// Généré par outils/generer-types.mjs : ne pas modifier à la main.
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
      analyses: {
        Row: {
          anomalie: string | null
          confiance: number | null
          conseils: string[]
          cree_le: string
          culture_estimee: string | null
          duree_ms: number | null
          erreur: string | null
          etat: string
          hors_perimetre: boolean
          id: string
          modele: string | null
          niveau_confiance: string | null
          note_utilisateur: string | null
          observation: string | null
          parcelle_id: string
          photo_chemin: string
          qualite_photo: string | null
          statut: string | null
          user_id: string
          zone: Json | null
        }
        Insert: {
          anomalie?: string | null
          confiance?: number | null
          conseils?: string[]
          cree_le?: string
          culture_estimee?: string | null
          duree_ms?: number | null
          erreur?: string | null
          etat?: string
          hors_perimetre?: boolean
          id?: string
          modele?: string | null
          niveau_confiance?: string | null
          note_utilisateur?: string | null
          observation?: string | null
          parcelle_id: string
          photo_chemin: string
          qualite_photo?: string | null
          statut?: string | null
          user_id: string
          zone?: Json | null
        }
        Update: {
          anomalie?: string | null
          confiance?: number | null
          conseils?: string[]
          cree_le?: string
          culture_estimee?: string | null
          duree_ms?: number | null
          erreur?: string | null
          etat?: string
          hors_perimetre?: boolean
          id?: string
          modele?: string | null
          niveau_confiance?: string | null
          note_utilisateur?: string | null
          observation?: string | null
          parcelle_id?: string
          photo_chemin?: string
          qualite_photo?: string | null
          statut?: string | null
          user_id?: string
          zone?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "analyses_parcelle_id_fkey"
            columns: ["parcelle_id"]
            isOneToOne: false
            referencedRelation: "parcelles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analyses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profils"
            referencedColumns: ["user_id"]
          },
        ]
      }
      cultures: {
        Row: {
          active: boolean
          id: string
          informations: string
          nom: string
          nom_scientifique: string | null
          ordre: number
        }
        Insert: {
          active?: boolean
          id: string
          informations?: string
          nom: string
          nom_scientifique?: string | null
          ordre?: number
        }
        Update: {
          active?: boolean
          id?: string
          informations?: string
          nom?: string
          nom_scientifique?: string | null
          ordre?: number
        }
        Relationships: []
      }
      exploitations: {
        Row: {
          cree_le: string
          description: string | null
          id: string
          localisation: string | null
          nom: string
          surface_ha: number | null
          user_id: string
        }
        Insert: {
          cree_le?: string
          description?: string | null
          id?: string
          localisation?: string | null
          nom: string
          surface_ha?: number | null
          user_id: string
        }
        Update: {
          cree_le?: string
          description?: string | null
          id?: string
          localisation?: string | null
          nom?: string
          surface_ha?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exploitations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profils"
            referencedColumns: ["user_id"]
          },
        ]
      }
      notifications: {
        Row: {
          contenu: string | null
          cree_le: string
          id: string
          lien: string | null
          lu: boolean
          parcelle_id: string | null
          titre: string
          type: string
          user_id: string
        }
        Insert: {
          contenu?: string | null
          cree_le?: string
          id?: string
          lien?: string | null
          lu?: boolean
          parcelle_id?: string | null
          titre: string
          type: string
          user_id: string
        }
        Update: {
          contenu?: string | null
          cree_le?: string
          id?: string
          lien?: string | null
          lu?: boolean
          parcelle_id?: string | null
          titre?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_parcelle_id_fkey"
            columns: ["parcelle_id"]
            isOneToOne: false
            referencedRelation: "parcelles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profils"
            referencedColumns: ["user_id"]
          },
        ]
      }
      parcelles: {
        Row: {
          cree_le: string
          culture_id: string | null
          description: string | null
          exploitation_id: string
          id: string
          nom: string
          surface_ha: number | null
          user_id: string
        }
        Insert: {
          cree_le?: string
          culture_id?: string | null
          description?: string | null
          exploitation_id: string
          id?: string
          nom: string
          surface_ha?: number | null
          user_id: string
        }
        Update: {
          cree_le?: string
          culture_id?: string | null
          description?: string | null
          exploitation_id?: string
          id?: string
          nom?: string
          surface_ha?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parcelles_culture_id_fkey"
            columns: ["culture_id"]
            isOneToOne: false
            referencedRelation: "cultures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parcelles_exploitation_id_fkey"
            columns: ["exploitation_id"]
            isOneToOne: false
            referencedRelation: "exploitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parcelles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profils"
            referencedColumns: ["user_id"]
          },
        ]
      }
      partages: {
        Row: {
          analyse_id: string
          avis_le: string | null
          avis_nom: string | null
          avis_texte: string | null
          avis_verdict: string | null
          cree_le: string
          destinataire: string | null
          expire_le: string
          id: string
          jeton: string
          revoque: boolean
          user_id: string
        }
        Insert: {
          analyse_id: string
          avis_le?: string | null
          avis_nom?: string | null
          avis_texte?: string | null
          avis_verdict?: string | null
          cree_le?: string
          destinataire?: string | null
          expire_le?: string
          id?: string
          jeton: string
          revoque?: boolean
          user_id: string
        }
        Update: {
          analyse_id?: string
          avis_le?: string | null
          avis_nom?: string | null
          avis_texte?: string | null
          avis_verdict?: string | null
          cree_le?: string
          destinataire?: string | null
          expire_le?: string
          id?: string
          jeton?: string
          revoque?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partages_analyse_id_fkey"
            columns: ["analyse_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profils"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profils: {
        Row: {
          cree_le: string
          nom: string
          region: string | null
          role: string
          telephone: string | null
          user_id: string
        }
        Insert: {
          cree_le?: string
          nom: string
          region?: string | null
          role?: string
          telephone?: string | null
          user_id: string
        }
        Update: {
          cree_le?: string
          nom?: string
          region?: string | null
          role?: string
          telephone?: string | null
          user_id?: string
        }
        Relationships: []
      }
      reglages: {
        Row: {
          actif: boolean
          cle: string
          message: string | null
          modifie_le: string
        }
        Insert: {
          actif?: boolean
          cle: string
          message?: string | null
          modifie_le?: string
        }
        Update: {
          actif?: boolean
          cle?: string
          message?: string | null
          modifie_le?: string
        }
        Relationships: []
      }
      retours: {
        Row: {
          cree_le: string
          facile: string
          id: string
          note: number
          texte: string | null
          user_id: string | null
          utile: string | null
        }
        Insert: {
          cree_le?: string
          facile: string
          id?: string
          note: number
          texte?: string | null
          user_id?: string | null
          utile?: string | null
        }
        Update: {
          cree_le?: string
          facile?: string
          id?: string
          note?: number
          texte?: string | null
          user_id?: string | null
          utile?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "retours_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profils"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tentatives: {
        Row: {
          cle: string
          id: number
          le: string
        }
        Insert: {
          cle: string
          id?: never
          le?: string
        }
        Update: {
          cle?: string
          id?: never
          le?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      photos_orphelines: {
        Args: { p_age_heures?: number; p_max?: number }
        Returns: string[]
      }
      rappels_a_envoyer: {
        Args: { p_jours?: number }
        Returns: {
          jours: number
          parcelle: string
          parcelle_id: string
          statut: string
          user_id: string
        }[]
      }
      tentative_permise: {
        Args: { p_cle: string; p_fenetre: number; p_max: number }
        Returns: boolean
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
