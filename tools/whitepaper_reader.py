"""Run after updating the PDF. Requires PyMuPDF and Pillow."""

import json
from pathlib import Path

import pymupdf
from PIL import Image

web = Path(__file__).resolve().parents[1] / "apps/web"
images = web / "public/white-paper-pages"
images.mkdir(exist_ok=True)
pdf = pymupdf.open(web / "public/AquaZeroFit-White-Paper.pdf")
pages = []
for page, (_, title, number) in zip(pdf, pdf.get_toc(), strict=True):
    assert number == page.number + 1
    pix = page.get_pixmap(matrix=pymupdf.Matrix(2.5, 2.5))
    Image.frombytes("RGB", (pix.width, pix.height), pix.samples).save(
        images / f"{number}.webp", quality=91
    )
    links = []
    for link in page.get_links():
        rect = link["from"]
        width, height = page.rect.width, page.rect.height
        target = link.get("uri") or link["page"] + 1
        if isinstance(target, str):
            assert target.startswith("https://")
        links.append(
            {
                "target": target,
                "label": " ".join(page.get_textbox(rect).split()),
                "bounds": [
                    round(v * 100, 3)
                    for v in (
                        rect.x0 / width,
                        rect.y0 / height,
                        rect.width / width,
                        rect.height / height,
                    )
                ],
            }
        )
    pages.append({"title": title, "text": page.get_text().strip(), "links": links})

(web / "src/pages/landing/whitePaper.json").write_text(
    json.dumps(pages, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
)
