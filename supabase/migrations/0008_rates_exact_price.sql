
DO $$
DECLARE
  r       RECORD;
  new_rates JSONB;
  tier    TEXT;
  tv      JSONB;
BEGIN
  FOR r IN
    SELECT id, rates
    FROM public.builder_profiles
    WHERE rates IS NOT NULL
      AND rates != '{}'::JSONB
      AND (
           (rates->'small'  ? 'from') OR
           (rates->'medium' ? 'from') OR
           (rates->'large'  ? 'from')
      )
  LOOP
    new_rates := '{}'::JSONB;

    FOREACH tier IN ARRAY ARRAY['small', 'medium', 'large']
    LOOP
      tv := r.rates->tier;
      IF tv IS NOT NULL THEN
        IF tv ? 'from' THEN
          new_rates := new_rates || jsonb_build_object(
            tier,
            jsonb_build_object(
              'enabled', TRUE,
              'blocks',  COALESCE((tv->>'blocks')::INT, 0),
              'price',   COALESCE((tv->>'from')::INT,   0)
            )
          );
        ELSE
          new_rates := new_rates || jsonb_build_object(tier, tv);
        END IF;
      END IF;
    END LOOP;

    UPDATE public.builder_profiles
    SET rates = new_rates
    WHERE id = r.id;
  END LOOP;
END;
$$;
