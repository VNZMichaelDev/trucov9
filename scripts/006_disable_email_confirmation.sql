-- Deshabilitar confirmación de email para permitir login inmediato
UPDATE auth.config 
SET raw_app_meta_data = jsonb_set(
  COALESCE(raw_app_meta_data, '{}'), 
  '{email_confirm}', 
  'false'
);

-- Permitir signups sin confirmación
UPDATE auth.config 
SET raw_app_meta_data = jsonb_set(
  COALESCE(raw_app_meta_data, '{}'), 
  '{enable_signup}', 
  'true'
);
