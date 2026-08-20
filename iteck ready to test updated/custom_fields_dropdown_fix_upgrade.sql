-- I Teck Management System — Custom Fields "dropdown" fix
-- Run with:  psql -U iteck_app -d iteck -f custom_fields_dropdown_fix_upgrade.sql
--
-- schema.sql originally allowed field_type IN ('text','number','date',
-- 'select','checkbox'), but the frontend (script.js) and API
-- (api/custom_fields.php) both use the value 'dropdown' for that field
-- type, not 'select'. Every attempt to create a dropdown custom field hit
-- this CHECK constraint and failed. This migration only touches the
-- constraint — no data is modified. Safe to run more than once.

ALTER TABLE custom_fields DROP CONSTRAINT IF EXISTS custom_fields_field_type_check;
ALTER TABLE custom_fields ADD CONSTRAINT custom_fields_field_type_check
  CHECK (field_type IN ('text','number','date','dropdown','checkbox'));
