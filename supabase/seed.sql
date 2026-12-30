-- =============================================================================
-- SSS & COMPANY (SSS Coir) — Seed Data (Zero fabricated claims)
-- All records are immediately editable through /admin once configured.
-- =============================================================================

insert into public.site_settings (
  id, company_name, brand_name, domain, email, whatsapp, phone, location,
  hero_headline, hero_subheadline, hero_primary_cta, hero_secondary_cta, footer_note
)
values (
  'primary',
  'SSS & COMPANY',
  'SSS Coir',
  'https://ssscoir.com',
  'info@ssscoir.com',
  '+91 99766 44440',
  '+91 99766 44440',
  'Pollachi, Tamil Nadu, India',
  '{"en":"Rooted in Nature. Connected to the World."}'::jsonb,
  '{"en":"Discover coconut coir solutions for international business requirements."}'::jsonb,
  '{"en":"Explore Products"}'::jsonb,
  '{"en":"Request a Quote"}'::jsonb,
  '{"en":"Coconut coir and related products supplied from Pollachi, Tamil Nadu, India for commercial buyers worldwide."}'::jsonb
)
on conflict (id) do nothing;

insert into public.product_categories (slug, name, description, sort_order)
values
  ('coco-peat', '{"en":"Coco Peat & Growing Media"}'::jsonb, '{"en":"Compressed blocks, bricks, grow bags, and buffered substrates for horticulture and commercial cultivation."}'::jsonb, 1),
  ('coir-fibre', '{"en":"Coir Fibre"}'::jsonb, '{"en":"Natural brown and white coconut husk fibres prepared for industrial, mattress, rope, and technical applications."}'::jsonb, 2),
  ('husk-chips', '{"en":"Husk Chips & Substrates"}'::jsonb, '{"en":"Cut coconut husk chips and graded blends engineered for drainage, aeration, and mulching."}'::jsonb, 3),
  ('yarn-mats', '{"en":"Yarn, Rope & Geotextiles"}'::jsonb, '{"en":"Spun coir yarn, braided rope, and woven erosion-control textiles derived from natural coconut fibre."}'::jsonb, 4)
on conflict (slug) do nothing;

insert into public.products (
  slug, category_slug, name, short_summary, description, image_url,
  specifications, packaging_options, applications, is_featured, sort_order
)
values
  (
    'coco-peat-blocks',
    'coco-peat',
    '{"en":"Compressed Coco Peat Blocks"}'::jsonb,
    '{"en":"High-compression coconut coir pith blocks suited for commercial growing media, potting soil blending, and bulk export."}'::jsonb,
    '{"en":"Processed from natural coconut husks in Pollachi, coco peat blocks offer strong water retention paired with balanced air porosity once hydrated. Wash level (low EC / high EC), sieving grade, and compression specifications are confirmed against each buyer''s order brief."}'::jsonb,
    '/images/product-coco-peat.svg',
    '[{"label":"Block Format","value":"Standard compressed block (dimensions per order)"},{"label":"EC / Wash Grade","value":"Low EC or High EC (confirmed per inquiry)"},{"label":"Moisture & Sieving","value":"Prepared to buyer specification"},{"label":"Buffering Option","value":"Unbuffered or buffered upon request"}]'::jsonb,
    '["Palletised with stretch wrap","Floor-loaded bulk stacking","Private-label sleeve option (upon discussion)"]'::jsonb,
    '["Commercial nurseries","Greenhouse substrates","Potting soil blending","Landscape conditioning"]'::jsonb,
    true,
    1
  ),
  (
    'coco-peat-grow-bags',
    'coco-peat',
    '{"en":"Coir Grow Bags & Slabs"}'::jsonb,
    '{"en":"Pre-compressed coir cultivation slabs enclosed in UV-stabilised grow bags for controlled-environment agriculture."}'::jsonb,
    '{"en":"Designed for commercial greenhouse and hydroponic growers, coir grow bags can be customised by pith-to-chip ratio, slab dimensions, and pre-cut planting or drainage holes according to crop requirements."}'::jsonb,
    '/images/product-grow-bag.svg',
    '[{"label":"Blend Ratio","value":"Coco peat and husk chip ratio per order"},{"label":"Dimensions","value":"Custom slab sizes available on request"},{"label":"Bag Outer","value":"UV-stabilised poly sleeve (white/black options)"},{"label":"Drain / Plant Holes","value":"Customised to buyer layout"}]'::jsonb,
    '["Bale-packed for container efficiency","Palletised export packing","Custom printing available on inquiry"]'::jsonb,
    '["Hydroponic vegetables","Berry cultivation","Protected floriculture","Commercial greenhouses"]'::jsonb,
    true,
    2
  ),
  (
    'natural-coir-fibre',
    'coir-fibre',
    '{"en":"Natural Coir Fibre Bales"}'::jsonb,
    '{"en":"Cleaned, dried coconut husk fibres prepared in hydraulic bales for mattresses, upholstery, ropes, and industrial composites."}'::jsonb,
    '{"en":"Extracted from coconut husks and cleaned for commercial consistency, natural coir fibre provides tensile strength, breathability, and biodegradability across bedding, automotive, horticultural, and yarn-spinning applications."}'::jsonb,
    '/images/product-coir-fibre.svg',
    '[{"label":"Fibre Type","value":"Brown / bristle / mattress grades (on request)"},{"label":"Moisture Target","value":"Controlled prior to baling (confirmed per order)"},{"label":"Bale Format","value":"Hydraulically pressed strapped bales"},{"label":"Impurity Control","value":"Screened to agreed specification"}]'::jsonb,
    '["Strapped compressed bales","Containerised dry loading","Labelling per buyer instruction"]'::jsonb,
    '["Mattresses & cushions","Coir yarn spinning","Rubberised coir sheets","Industrial filtration & padding"]'::jsonb,
    true,
    3
  ),
  (
    'coconut-husk-chips',
    'husk-chips',
    '{"en":"Graded Coconut Husk Chips"}'::jsonb,
    '{"en":"Cleanly cut coconut husk pieces delivering structural drainage, aeration, and moisture buffering for specialty mixes."}'::jsonb,
    '{"en":"Used standalone or blended with coco peat, graded coconut husk chips create durable pore space in horticultural mixes, orchid media, terrarium bedding, and decorative landscape mulching."}'::jsonb,
    '/images/product-husk-chips.svg',
    '[{"label":"Cut Grade","value":"Fine, medium, or coarse chips (per order)"},{"label":"Wash Level","value":"Low EC or standard unwashed options"},{"label":"Presentation","value":"Compressed blocks or loose bulk bags"},{"label":"Custom Blends","value":"Peat + chip mixes available on inquiry"}]'::jsonb,
    '["Compressed wrapped blocks","Jumbo / woven bulk bags","Palletised export units"]'::jsonb,
    '["Orchid & epiphyte mixes","Blueberry & nursery beds","Landscape mulching","Animal & terrarium bedding"]'::jsonb,
    true,
    4
  ),
  (
    'coir-yarn-rope',
    'yarn-mats',
    '{"en":"Spun Coir Yarn & Braided Rope"}'::jsonb,
    '{"en":"Two-ply natural coir yarn and multi-strand ropes suited for agriculture, horticulture, tying, and woven crafts."}'::jsonb,
    '{"en":"Twisted from strong natural coconut fibres, coir yarn and rope deliver biodegradable binding performance for trellising, hop and vine cultivation, marine applications, and mat manufacturing."}'::jsonb,
    '/images/product-coir-yarn.svg',
    '[{"label":"Construction","value":"2-ply yarn or multi-strand rope"},{"label":"Thickness / Runnage","value":"Specified at quote stage"},{"label":"Spool / Coil Weight","value":"Packed in coils, spools, or dholls"},{"label":"Treatment","value":"Natural untreated finish"}]'::jsonb,
    '["Compressed bales of hanks","Wrapped spools or coils","Palletised export bundles"]'::jsonb,
    '["Agricultural trellising","Vine & hop tying","Mat & carpet weaving","Packaging & craft supply"]'::jsonb,
    false,
    5
  ),
  (
    'coir-erosion-control-mats',
    'yarn-mats',
    '{"en":"Coir Geotextile & Erosion Mats"}'::jsonb,
    '{"en":"Open-weave biodegradable coconut coir blankets supporting soil stabilisation, slope protection, and vegetation growth."}'::jsonb,
    '{"en":"Woven from natural coir yarn, geotextile rolls help slow surface runoff and shield emerging vegetation on embankments, roadways, and civil landscaping sites while gradually returning organic matter to the soil."}'::jsonb,
    '/images/product-erosion-mat.svg',
    '[{"label":"GSM / Density","value":"Multiple open-weave weights per order"},{"label":"Roll Width & Length","value":"Customised to project specifications"},{"label":"Material","value":"100% natural spun coir yarn"},{"label":"Biodegradability","value":"Natural organic breakdown over time"}]'::jsonb,
    '["Tightly rolled bales","Weather-protected wrapping","Container-optimised stacking"]'::jsonb,
    '["Slope stabilisation","Riverbank & embankment care","Civil landscaping","Turf & seed protection"]'::jsonb,
    false,
    6
  )
on conflict (slug) do nothing;

-- Note: After creating an admin user in Supabase Auth (Authentication > Users),
-- promote them to CMS admin by running:
--   insert into public.admin_profiles (id, email, full_name, role)
--   values ('<AUTH_USER_UUID>', 'info@ssscoir.com', 'SSS Coir Admin', 'owner');
