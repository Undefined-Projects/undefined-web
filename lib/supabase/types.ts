
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "avances": {
                  Row: {
                    "completada_en": string,"equipo_id": string,"fase_id": string,"registrado_por": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "completada_en"?: string,"equipo_id": string,"fase_id": string,"registrado_por"?: string | null
                  }
                  Update: {
                    "completada_en"?: string,"equipo_id"?: string,"fase_id"?: string,"registrado_por"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "avances_equipo_id_fkey"
      columns: ["equipo_id"]
isOneToOne: false
      referencedRelation: "equipos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "avances_equipo_id_fkey"
      columns: ["equipo_id"]
isOneToOne: false
      referencedRelation: "tabla_posiciones"
      referencedColumns: ["equipo_id"]
    },{
      foreignKeyName: "avances_fase_id_fkey"
      columns: ["fase_id"]
isOneToOne: false
      referencedRelation: "fases"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "avances_registrado_por_fkey"
      columns: ["registrado_por"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"casas": {
                  Row: {
                    "actualizada": string,"diseno": NonNullable<Json>,"parcela": number,"perfil_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizada"?: string,"diseno": NonNullable<Json>,"parcela": number,"perfil_id": string
                  }
                  Update: {
                    "actualizada"?: string,"diseno"?: NonNullable<Json>,"parcela"?: number,"perfil_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "casas_perfil_id_fkey"
      columns: ["perfil_id"]
isOneToOne: true
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"concurso_casas": {
                  Row: {
                    "concurso_id": string,"diseno": NonNullable<Json>,"parcela": number,"perfil_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "concurso_id": string,"diseno": NonNullable<Json>,"parcela": number,"perfil_id": string
                  }
                  Update: {
                    "concurso_id"?: string,"diseno"?: NonNullable<Json>,"parcela"?: number,"perfil_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "concurso_casas_concurso_id_fkey"
      columns: ["concurso_id"]
isOneToOne: false
      referencedRelation: "concursos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "concurso_casas_perfil_id_fkey"
      columns: ["perfil_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"concurso_votos": {
                  Row: {
                    "categoria": string,"concurso_id": string,"creado_en": string,"perfil_id": string,"votante": string
                  }
                  ComputedFields: never
                  Insert: {
                    "categoria": string,"concurso_id": string,"creado_en"?: string,"perfil_id": string,"votante": string
                  }
                  Update: {
                    "categoria"?: string,"concurso_id"?: string,"creado_en"?: string,"perfil_id"?: string,"votante"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "concurso_votos_concurso_id_perfil_id_fkey"
      columns: ["concurso_id","perfil_id"]
isOneToOne: false
      referencedRelation: "concurso_casas"
      referencedColumns: ["concurso_id","perfil_id"]
    },{
      foreignKeyName: "concurso_votos_votante_fkey"
      columns: ["votante"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"concursos": {
                  Row: {
                    "categorias": (string)[],"congelado_en": string | null,"construccion_hasta": string,"creado_en": string,"descripcion": string | null,"id": string,"nombre": string,"slug": string,"votacion_hasta": string
                  }
                  ComputedFields: never
                  Insert: {
                    "categorias": (string)[],"congelado_en"?: string | null,"construccion_hasta": string,"creado_en"?: string,"descripcion"?: string | null,"id"?: string,"nombre": string,"slug": string,"votacion_hasta": string
                  }
                  Update: {
                    "categorias"?: (string)[],"congelado_en"?: string | null,"construccion_hasta"?: string,"creado_en"?: string,"descripcion"?: string | null,"id"?: string,"nombre"?: string,"slug"?: string,"votacion_hasta"?: string
                  }
                  Relationships: [
                    
                  ]
                },"datos_personales": {
                  Row: {
                    "actualizado_en": string,"carrera": string | null,"codigo_postal": string,"correo_contacto": string,"curp": string,"escuela": string | null,"genero": Database["public"]['Enums']["genero"],"nacimiento": string,"nombre_completo": string,"ocupacion": Database["public"]['Enums']["ocupacion"],"perfil_id": string,"periodo": number | null,"periodo_tipo": Database["public"]['Enums']["periodo_escolar"] | null,"privacidad_aceptada_en": string,"telefono": string,"tutor_autoriza": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "actualizado_en"?: string,"carrera"?: string | null,"codigo_postal": string,"correo_contacto": string,"curp": string,"escuela"?: string | null,"genero": Database["public"]['Enums']["genero"],"nacimiento": string,"nombre_completo": string,"ocupacion": Database["public"]['Enums']["ocupacion"],"perfil_id": string,"periodo"?: number | null,"periodo_tipo"?: Database["public"]['Enums']["periodo_escolar"] | null,"privacidad_aceptada_en"?: string,"telefono": string,"tutor_autoriza"?: boolean
                  }
                  Update: {
                    "actualizado_en"?: string,"carrera"?: string | null,"codigo_postal"?: string,"correo_contacto"?: string,"curp"?: string,"escuela"?: string | null,"genero"?: Database["public"]['Enums']["genero"],"nacimiento"?: string,"nombre_completo"?: string,"ocupacion"?: Database["public"]['Enums']["ocupacion"],"perfil_id"?: string,"periodo"?: number | null,"periodo_tipo"?: Database["public"]['Enums']["periodo_escolar"] | null,"privacidad_aceptada_en"?: string,"telefono"?: string,"tutor_autoriza"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "datos_personales_perfil_id_fkey"
      columns: ["perfil_id"]
isOneToOne: true
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"equipo_codigos": {
                  Row: {
                    "codigo": string,"equipo_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo": string,"equipo_id": string
                  }
                  Update: {
                    "codigo"?: string,"equipo_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "equipo_codigos_equipo_id_fkey"
      columns: ["equipo_id"]
isOneToOne: true
      referencedRelation: "equipos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "equipo_codigos_equipo_id_fkey"
      columns: ["equipo_id"]
isOneToOne: true
      referencedRelation: "tabla_posiciones"
      referencedColumns: ["equipo_id"]
    }
                  ]
                },"equipos": {
                  Row: {
                    "creado_en": string,"evento_id": string,"id": string,"integrantes_externos": number | null,"logo": string | null,"nombre": string,"proyecto": string | null,"puntos": number | null,"repo": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"evento_id": string,"id"?: string,"integrantes_externos"?: number | null,"logo"?: string | null,"nombre": string,"proyecto"?: string | null,"puntos"?: number | null,"repo"?: string | null
                  }
                  Update: {
                    "creado_en"?: string,"evento_id"?: string,"id"?: string,"integrantes_externos"?: number | null,"logo"?: string | null,"nombre"?: string,"proyecto"?: string | null,"puntos"?: number | null,"repo"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "equipos_evento_id_fkey"
      columns: ["evento_id"]
isOneToOne: false
      referencedRelation: "eventos"
      referencedColumns: ["id"]
    }
                  ]
                },"evento_fotos": {
                  Row: {
                    "creado_en": string,"evento_id": string,"id": string,"orden": number,"pie": string | null,"ruta": string | null,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"evento_id": string,"id"?: string,"orden"?: number,"pie"?: string | null,"ruta"?: string | null,"url": string
                  }
                  Update: {
                    "creado_en"?: string,"evento_id"?: string,"id"?: string,"orden"?: number,"pie"?: string | null,"ruta"?: string | null,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "evento_fotos_evento_id_fkey"
      columns: ["evento_id"]
isOneToOne: false
      referencedRelation: "eventos"
      referencedColumns: ["id"]
    }
                  ]
                },"eventos": {
                  Row: {
                    "calificacion": Database["public"]['Enums']["calificacion"],"contenido": Json | null,"creado_en": string,"cupo": number | null,"descripcion": string | null,"destacado": boolean,"equipo_max": number,"equipo_min": number,"estado": Database["public"]['Enums']["estado_evento"],"id": string,"imagen": string | null,"inicia_en": string | null,"modalidad": Database["public"]['Enums']["modalidad"],"nombre": string,"numero": number | null,"sede": string | null,"slug": string,"termina_en": string | null,"tipo": Database["public"]['Enums']["tipo_evento"]
                  }
                  ComputedFields: never
                  Insert: {
                    "calificacion"?: Database["public"]['Enums']["calificacion"],"contenido"?: Json | null,"creado_en"?: string,"cupo"?: number | null,"descripcion"?: string | null,"destacado"?: boolean,"equipo_max"?: number,"equipo_min"?: number,"estado"?: Database["public"]['Enums']["estado_evento"],"id"?: string,"imagen"?: string | null,"inicia_en"?: string | null,"modalidad"?: Database["public"]['Enums']["modalidad"],"nombre": string,"numero"?: number | null,"sede"?: string | null,"slug": string,"termina_en"?: string | null,"tipo": Database["public"]['Enums']["tipo_evento"]
                  }
                  Update: {
                    "calificacion"?: Database["public"]['Enums']["calificacion"],"contenido"?: Json | null,"creado_en"?: string,"cupo"?: number | null,"descripcion"?: string | null,"destacado"?: boolean,"equipo_max"?: number,"equipo_min"?: number,"estado"?: Database["public"]['Enums']["estado_evento"],"id"?: string,"imagen"?: string | null,"inicia_en"?: string | null,"modalidad"?: Database["public"]['Enums']["modalidad"],"nombre"?: string,"numero"?: number | null,"sede"?: string | null,"slug"?: string,"termina_en"?: string | null,"tipo"?: Database["public"]['Enums']["tipo_evento"]
                  }
                  Relationships: [
                    
                  ]
                },"fases": {
                  Row: {
                    "descripcion": string | null,"evento_id": string,"id": string,"nombre": string,"orden": number,"tema": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "descripcion"?: string | null,"evento_id": string,"id"?: string,"nombre": string,"orden": number,"tema"?: string | null
                  }
                  Update: {
                    "descripcion"?: string | null,"evento_id"?: string,"id"?: string,"nombre"?: string,"orden"?: number,"tema"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fases_evento_id_fkey"
      columns: ["evento_id"]
isOneToOne: false
      referencedRelation: "eventos"
      referencedColumns: ["id"]
    }
                  ]
                },"miembros": {
                  Row: {
                    "asistencia_en": string | null,"asistio": boolean,"capitan": boolean,"equipo_id": string,"evento_id": string,"id": string,"nombre": string | null,"perfil_id": string | null,"responsiva_en": string | null,"unido_en": string
                  }
                  ComputedFields: never
                  Insert: {
                    "asistencia_en"?: string | null,"asistio"?: boolean,"capitan"?: boolean,"equipo_id": string,"evento_id": string,"id"?: string,"nombre"?: string | null,"perfil_id"?: string | null,"responsiva_en"?: string | null,"unido_en"?: string
                  }
                  Update: {
                    "asistencia_en"?: string | null,"asistio"?: boolean,"capitan"?: boolean,"equipo_id"?: string,"evento_id"?: string,"id"?: string,"nombre"?: string | null,"perfil_id"?: string | null,"responsiva_en"?: string | null,"unido_en"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "miembros_equipo_id_fkey"
      columns: ["equipo_id"]
isOneToOne: false
      referencedRelation: "equipos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "miembros_equipo_id_fkey"
      columns: ["equipo_id"]
isOneToOne: false
      referencedRelation: "tabla_posiciones"
      referencedColumns: ["equipo_id"]
    },{
      foreignKeyName: "miembros_evento_id_fkey"
      columns: ["evento_id"]
isOneToOne: false
      referencedRelation: "eventos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "miembros_perfil_id_fkey"
      columns: ["perfil_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"perfiles": {
                  Row: {
                    "avatar": string | null,"bio": string | null,"ciudad": string | null,"creado_en": string,"en_mundo": boolean,"es_admin": boolean,"github": string | null,"id": string,"intereses": (string)[],"nombre": string,"usuario": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar"?: string | null,"bio"?: string | null,"ciudad"?: string | null,"creado_en"?: string,"en_mundo"?: boolean,"es_admin"?: boolean,"github"?: string | null,"id": string,"intereses"?: (string)[],"nombre": string,"usuario": string
                  }
                  Update: {
                    "avatar"?: string | null,"bio"?: string | null,"ciudad"?: string | null,"creado_en"?: string,"en_mundo"?: boolean,"es_admin"?: boolean,"github"?: string | null,"id"?: string,"intereses"?: (string)[],"nombre"?: string,"usuario"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reto_intentos": {
                  Row: {
                    "n": number,"perfil_id": string,"reto_id": string,"ventana": string
                  }
                  ComputedFields: never
                  Insert: {
                    "n"?: number,"perfil_id": string,"reto_id": string,"ventana"?: string
                  }
                  Update: {
                    "n"?: number,"perfil_id"?: string,"reto_id"?: string,"ventana"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reto_intentos_perfil_id_fkey"
      columns: ["perfil_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reto_intentos_reto_id_fkey"
      columns: ["reto_id"]
isOneToOne: false
      referencedRelation: "retos"
      referencedColumns: ["id"]
    }
                  ]
                },"reto_resueltos": {
                  Row: {
                    "perfil_id": string,"puntos": number,"resuelto_en": string,"reto_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "perfil_id": string,"puntos": number,"resuelto_en"?: string,"reto_id": string
                  }
                  Update: {
                    "perfil_id"?: string,"puntos"?: number,"resuelto_en"?: string,"reto_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reto_resueltos_perfil_id_fkey"
      columns: ["perfil_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reto_resueltos_reto_id_fkey"
      columns: ["reto_id"]
isOneToOne: false
      referencedRelation: "retos"
      referencedColumns: ["id"]
    }
                  ]
                },"retos": {
                  Row: {
                    "abre_en": string,"cierra_en": string,"creado_en": string,"enunciado": string,"explicacion": string | null,"id": string,"pista": string | null,"puntos": number,"respuestas": (string)[],"titulo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "abre_en"?: string,"cierra_en": string,"creado_en"?: string,"enunciado": string,"explicacion"?: string | null,"id"?: string,"pista"?: string | null,"puntos"?: number,"respuestas": (string)[],"titulo": string
                  }
                  Update: {
                    "abre_en"?: string,"cierra_en"?: string,"creado_en"?: string,"enunciado"?: string,"explicacion"?: string | null,"id"?: string,"pista"?: string | null,"puntos"?: number,"respuestas"?: (string)[],"titulo"?: string
                  }
                  Relationships: [
                    
                  ]
                },"sin_equipo": {
                  Row: {
                    "creado_en": string,"evento_id": string,"nota": string | null,"perfil_id": string,"responsiva_en": string,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "creado_en"?: string,"evento_id": string,"nota"?: string | null,"perfil_id": string,"responsiva_en"?: string,"visible"?: boolean
                  }
                  Update: {
                    "creado_en"?: string,"evento_id"?: string,"nota"?: string | null,"perfil_id"?: string,"responsiva_en"?: string,"visible"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "sin_equipo_evento_id_fkey"
      columns: ["evento_id"]
isOneToOne: false
      referencedRelation: "eventos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sin_equipo_perfil_id_fkey"
      columns: ["perfil_id"]
isOneToOne: false
      referencedRelation: "perfiles"
      referencedColumns: ["id"]
    }
                  ]
                },"visitas": {
                  Row: {
                    "dia": string,"n": number,"ruta": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dia"?: string,"n"?: number,"ruta": string
                  }
                  Update: {
                    "dia"?: string,"n"?: number,"ruta"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "tabla_posiciones": {
                  Row: {
                    "calificacion": Database["public"]['Enums']["calificacion"],"equipo_id": string,"evento_id": string,"fases": number | null,"integrantes": number | null,"logo": string | null,"nombre": string,"posicion": number | null,"proyecto": string | null,"puntos": number | null,"repo": string | null,"tiempo": string | null,"ultima_en": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "equipos_evento_id_fkey"
      columns: ["evento_id"]
isOneToOne: false
      referencedRelation: "eventos"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "asignar_equipo":
{ Args: { "p_equipo": string,"p_evento": string,"p_perfil": string }; Returns: undefined
                           },
"buscan_equipo":
{ Args: { "p_evento": string }; Returns: {
              "avatar": string,"desde": string,"intereses": (string)[],"nombre": string,"nota": string,"usuario": string
            }[]
                           },
"buscar_equipo":
{ Args: { "p_evento": string,"p_responsiva": boolean }; Returns: undefined
                           },
"cancelar_sin_equipo":
{ Args: { "p_evento": string }; Returns: undefined
                           },
"casa_booleano":
{ Args: { "k": string,"p": Json }; Returns: boolean
                           },
"casa_entero":
{ Args: { "a": number,"b": number,"k": string,"p": Json }; Returns: number
                           },
"casa_objetos":
{ Args: { "p": Json }; Returns: Json
                           },
"congelar_concursos":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"crear_equipo":
{ Args: { "p_evento": string,"p_nombre": string,"p_responsiva": boolean }; Returns: string
                           },
"dejar_equipo":
{ Args: { "p_equipo": string }; Returns: undefined
                           },
"es_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"fundar_equipo":
{ Args: { "p_evento": string,"p_nombre": string }; Returns: string
                           },
"guardar_casa":
{ Args: { "p_diseno": Json }; Returns: number
                           },
"inscribirse":
{ Args: { "p_evento": string,"p_responsiva": boolean }; Returns: string
                           },
"intereses_validos":
{ Args: { "t": (string)[] }; Returns: boolean
                           },
"mostrarme_buscando":
{ Args: { "p_evento": string,"p_nota"?: string,"p_visible": boolean }; Returns: undefined
                           },
"normalizar_respuesta":
{ Args: { "t": string }; Returns: string
                           },
"nuevo_codigo":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"participacion_concurso":
{ Args: { "p_concurso": string }; Returns: {
              "categoria": string,"votos": number
            }[]
                           },
"podios_barrio":
{ Args: Record<PropertyKey, never>; Returns: {
              "categoria": string,"concurso_id": string,"lugar": number,"perfil_id": string
            }[]
                           },
"quitar_casa":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"quitar_voto":
{ Args: { "p_categoria": string,"p_concurso": string }; Returns: undefined
                           },
"registrar_visita":
{ Args: { "p_contar"?: boolean,"p_ruta": string }; Returns: number
                           },
"responder_reto":
{ Args: { "p_respuesta": string,"p_reto": string }; Returns: boolean
                           },
"resultados_concurso":
{ Args: { "p_concurso": string }; Returns: {
              "avatar": string,"categoria": string,"lugar": number,"nombre": string,"usuario": string,"votos": number
            }[]
                           },
"retos_publicos":
{ Args: Record<PropertyKey, never>; Returns: {
              "abre_en": string,"cierra_en": string,"enunciado": string,"explicacion": string,"id": string,"pista": string,"puntos": number,"resueltos": number,"titulo": string
            }[]
                           },
"revisar_inscripcion":
{ Args: { "p_evento": string }; Returns: undefined
                           },
"salir_equipo":
{ Args: { "p_equipo": string }; Returns: undefined
                           },
"unirse_equipo":
{ Args: { "p_codigo": string,"p_responsiva": boolean }; Returns: string
                           },
"unirse_por_lista":
{ Args: { "p_codigo": string,"p_equipo": string }; Returns: string
                           },
"verificar_constancia":
{ Args: { "p_folio": string }; Returns: {
              "evento": string,"fecha": string,"nombre": string,"tipo": Database["public"]['Enums']["tipo_evento"]
            }[]
                           },
"votar_casa":
{ Args: { "p_casa": string,"p_categoria": string,"p_concurso": string }; Returns: undefined
                           }
          }
          Enums: {
            "calificacion": "fases_tiempo"|"puntos"|"asistencia","estado_evento": "proxima"|"inscripciones"|"en_curso"|"finalizada","genero": "hombre"|"mujer"|"otro"|"prefiero_no_decir","modalidad": "equipos"|"individual","ocupacion": "estudia"|"trabaja"|"ambos"|"ninguna","periodo_escolar": "semestre"|"cuatrimestre"|"trimestre","tipo_evento": "hackmethon"|"concurso"|"taller"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "calificacion": ["fases_tiempo", "puntos", "asistencia"],"estado_evento": ["proxima", "inscripciones", "en_curso", "finalizada"],"genero": ["hombre", "mujer", "otro", "prefiero_no_decir"],"modalidad": ["equipos", "individual"],"ocupacion": ["estudia", "trabaja", "ambos", "ninguna"],"periodo_escolar": ["semestre", "cuatrimestre", "trimestre"],"tipo_evento": ["hackmethon", "concurso", "taller"]
          }
        }
} as const
