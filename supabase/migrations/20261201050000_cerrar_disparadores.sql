-- Las funciones de disparadores (triggers) no deben poder llamarse por la API (/rest/v1/rpc/...).
-- Postgres revisa el permiso EXECUTE solo al crear el disparador, así que siguen funcionando igual.
-- (es_admin() se queda abierta: la usan los permisos de lectura pública de eventos y fases.)
revoke execute on function public.crear_perfil()         from public, anon, authenticated;
revoke execute on function public.limpiar_equipo_vacio() from public, anon, authenticated;
revoke execute on function public.solo_admin_puntos()    from public, anon, authenticated;
revoke execute on function public.validar_inscripcion()  from public, anon, authenticated;
