# Coach art (generated)

The transparent HD WebP portraits and alternate outfits are the masters.
Run `node tools/coaches/sync-hd.mjs` to generate web previews, face crops
and matching Android assets. Check the face anchors in the script when
replacing a pose. The legacy white-background importer is for older sources.

Each coach directory may also contain `celebrate.webp` and `encourage.webp`
expression variants. Those are optional and are dropped in by hand — the
app falls back to `avatar.webp` for any that are missing, and to a tinted
monogram when even that is absent.
