ALTER TABLE public.provider_applications DROP CONSTRAINT IF EXISTS provider_applications_user_fk;
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_customer_id_fkey;
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_cancelled_by_fkey;
ALTER TABLE public.reviews DROP CONSTRAINT IF EXISTS reviews_customer_id_fkey;
ALTER TABLE public.favorites DROP CONSTRAINT IF EXISTS favorites_user_id_fkey;
COMMENT ON TABLE public.bookings IS 'Q marketplace appointments, with access controlled by authenticated customer, listing owner, or admin policies.';