"""Check release APK size and offline artwork against the public HD masters."""
from pathlib import Path
import sys
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[3]
WEB = ROOT / "apps/web/public/coaches"
# The previous 12 MiB budget already included 1,339,014 bytes of coach files.
# Keep the original allowance for everything else, including native libraries.
CORE_LIMIT = 12 * 1024**2 - 1_339_014
ART_LIMIT = 10_752 * 1024


def check(apk):
    portraits = sorted(WEB.glob("*/portrait-hd.webp"))
    if len(portraits) != 32:
        raise ValueError(f"Expected 32 coach portraits, found {len(portraits)}")
    masters = portraits + list(WEB.glob("*/variant-hd.webp"))
    masters += [p.with_name("avatar.webp") for p in portraits]
    masters += [WEB / "akin" / name for name in ("guard.webp", "lift.webp")]
    art_bytes = 0
    with ZipFile(apk) as archive:
        for master in masters:
            name = "assets/coaches/" + master.relative_to(WEB).as_posix().replace("-hd.webp", ".webp")
            if archive.read(name) != master.read_bytes():
                raise ValueError(f"Missing or changed HD artwork: {name}")
            art_bytes += archive.getinfo(name).compress_size

    # Only verified assets are excluded. Extra files still count against core.
    total = apk.stat().st_size
    core = total - art_bytes
    print(f"APK {total:,} bytes: {core:,} core, {art_bytes:,} verified art ({len(masters)} files)")
    if art_bytes > ART_LIMIT:
        raise ValueError(f"Coach art exceeds {ART_LIMIT:,} bytes")
    if core > CORE_LIMIT:
        raise ValueError(f"Core exceeds {CORE_LIMIT:,} bytes. Check native libraries.")


if __name__ == "__main__":
    check(Path(sys.argv[1]))
