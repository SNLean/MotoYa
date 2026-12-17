begin;

-- Seis dígitos hexadecimales, asignados una sola vez incluso para filas existentes.
create sequence privado.codigo_ads_seq maxvalue 16777215 no cycle;
alter table privado.anuncios add column codigo text not null
  default ('MTYA-ADS-' || upper(lpad(to_hex(nextval('privado.codigo_ads_seq')), 6, '0')))
  unique check (codigo ~ '^MTYA-ADS-[0-9A-F]{6}$');
alter sequence privado.codigo_ads_seq owned by privado.anuncios.codigo;

commit;
