"""Build the public white paper with Python, reportlab, pillow, fonttools and brotli."""

from io import BytesIO
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageOps
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics as metrics
from reportlab.pdfbase.ttfonts import TTFont as Face
from reportlab.pdfgen.canvas import Canvas

public = Path(__file__).resolve().parents[1] / "apps/web/public"
for name, weight in [("Body", 450), ("Bold", 750), ("Head", 800)]:
    file = (
        "barlow-condensed-latin-800-normal"
        if name == "Head"
        else "dm-sans-latin-wght-normal"
    )
    font = TTFont(public / f"fonts/{file}.woff2")
    if "fvar" in font:
        font = instantiateVariableFont(font, {"wght": weight})
    font.flavor = None
    data = BytesIO()
    font.save(data)
    metrics.registerFont(Face(name, BytesIO(data.getvalue())))

W, H = 480, 680
c = Canvas(str(public / "AquaZeroFit-White-Paper.pdf"), pagesize=(W, H), invariant=True)
c.setTitle("AquaZeroFit  |  Why a rest day counts")
c.setAuthor("AquaZeroFit")
c.setSubject("Product white paper  /  Edition 01  /  December 2026")
site = "https://aquazerofit.com"
repo = "https://github.com/LuminaraDigital/aquazerofit"
black, paper, cyan, sea = "#08171D", "#F4F8F6", "#43F5DA", "#006C64"


def box(x, y, w, h, col):
    c.setFillColor(HexColor(col))
    c.rect(x, H - y - h, w, h, fill=1, stroke=0)


def txt(x, y, s, size=11, font="Body", col=None):
    assert x + metrics.stringWidth(s, font, size) < W - 2, s
    c.setFillColor(HexColor(col or ink))
    c.setFont(font, size)
    c.drawString(x, H - y, s)


def para(x, y, w, s, size=11.4, lead=16, col=None):
    line = ""
    for word in s.split():
        test = (line + " " + word).strip()
        if metrics.stringWidth(test, "Body", size) > w:
            txt(x, y, line, size, col=col)
            line = word
            y += lead
        else:
            line = test
    txt(x, y, line, size, col=col)
    return y + lead


def art(path, x, y, w, h, cover=False, rounded=False):
    a = Image.open(public / path).convert("RGBA")
    if cover:
        a = ImageOps.fit(a, (int(w * 3), int(h * 3)))
    else:
        a.thumbnail((int(w * 3), int(h * 3)))
        w0, h0 = a.size
        scale = min(w / w0, h / h0)
        x += (w - w0 * scale) / 2
        y += (h - h0 * scale) / 2
        w, h = w0 * scale, h0 * scale
    flat = Image.new("RGB", a.size, bg)
    flat.paste(a, mask=a.getchannel("A"))
    buf = BytesIO()
    flat.save(buf, "JPEG", quality=93, subsampling=0)
    c.saveState()
    if rounded:
        path = c.beginPath()
        path.roundRect(x, H - y - h, w, h, 13)
        c.clipPath(path, stroke=0)
    c.drawImage(ImageReader(BytesIO(buf.getvalue())), x, H - y - h, w, h)
    c.restoreState()


def link(x, y, label, url):
    txt(x, y, label, 10, "Bold", accent)
    w = metrics.stringWidth(label, "Bold", 10)
    box(x, y + 3, w, 0.65, accent)
    c.linkURL(url, (x, H - y - 6, x + w, H - y + 12), relative=0, thickness=0)


def page(n, title, dark=False):
    global bg, ink, accent, muted, rule
    if n > 1:
        c.showPage()
    bg, ink, accent, muted, rule = (
        (black, paper, cyan, "#B7CFD2", "#385157")
        if dark
        else (paper, black, sea, "#415A60", "#AEC3C1")
    )
    box(0, 0, W, H, bg)
    c.bookmarkPage(str(n))
    c.addOutlineEntry(title, str(n))
    if n > 1:
        txt(32, 33, "AQUAZEROFIT", 14, "Head")
        txt(145, 32, title.upper(), 8.5, "Bold", accent)
        txt(428, 33, f"{n:02}", 13, "Head")
        box(32, 46, 416, 0.7, rule)
        box(32, 634, 416, 0.7, rule)
        txt(32, 654, "PRODUCT WHITE PAPER     /     DEC 2026", 8, "Bold", muted)
        txt(381, 654, "CONTENTS", 8, "Bold", muted)
        c.linkRect("", "2", (375, 18, 450, 40), thickness=0)


def title(s):
    txt(32, 99, s, min(41, 416 / metrics.stringWidth(s, "Head", 1)), "Head")


def block(x, y, w, label, body):
    txt(x, y, label, 17, "Head", accent)
    return para(x, y + 21, w, body) + 15


def phone(name, caption):
    art(f"screenshots/{name}@2x.webp", 267, 139, 181, 395, rounded=True)
    txt(268, 551, "ANDROID    /    " + caption, 8, "Bold", muted)


page(1, "Why a rest day counts", True)

art("campaign/akin.webp", -35, 201, 560, 448)
art("mark.png", 30, 24, 33, 33)
txt(71, 48, "AquaZeroFit", 24, "Head")
txt(332, 44, "WHITE PAPER    /    01", 10, "Bold", cyan)
txt(30, 125, "WHY A REST DAY", 61, "Head")
txt(30, 187, "COUNTS.", 78, "Head", cyan)
box(0, 565, 480, 115, black)
box(32, 565, 416, 2, cyan)
txt(32, 601, "Inside the game that rewards showing up", 19, "Bold")
txt(32, 624, "Food, training and AI coaching in AquaZeroFit", 13)
txt(32, 658, "DECEMBER 2026", 9, "Bold", cyan)
txt(345, 658, "AQUAZEROFIT.COM", 9, "Bold", cyan)

page(2, "Abstract & contents")
title("WHAT SHOULD A GAME REWARD?")
para(
    32,
    139,
    407,
    "Give someone points for lifting more and the game asks for a heavier bar. Give them points for eating less and every meal becomes a penalty. A wellness app has to choose its rules carefully.",
    14,
    20,
)
para(
    32,
    238,
    408,
    "AquaZeroFit gives people a fighter to train with and a record of the work they do. A meal, a workout and a day of recovery can all move a player forward. The same breakfast earns the same experience points whether it is a bowl of oats or a full plate of eggs.",
    12,
    17,
)
txt(32, 349, "IN THIS PAPER", 16, "Head", accent)
for i, (label, num) in enumerate(
    [
        ("Two days with Maya", 3),
        ("From a photograph to a meal log", 4),
        ("How the calculator works", 5),
        ("Training with a change of plan", 6),
        ("The scoring rules", 7),
        ("Meet the corner team", 8),
        ("What the AI can decide", 9),
        ("Consent and data controls", 10),
        ("Access, credits and Telegram Stars", 11),
        ("Try it and check the sources", 12),
    ]
):
    y = 373 + i * 24
    box(32, y - 14, 416, 0.55, rule)
    txt(32, y, f"{num:02}", 10, "Bold", accent)
    txt(70, y, label, 11, "Bold")
    c.linkRect("", str(num), (32, H - y - 6, 448, H - y + 14), thickness=0)

page(3, "A player story", True)
title("THE SHIFT RAN LATE.")
phone("dashboard", "TODAY")
txt(32, 150, "MONDAY    /    7.40 PM", 10, "Bold", accent)
y = para(
    32,
    180,
    211,
    "Maya gets home just as her boxing class starts across town. Her gloves are still in the boot. She has twenty minutes before dinner.",
    13,
    18,
)
y = para(
    32,
    y + 12,
    211,
    "She opens AquaZeroFit, finds shadow boxing and clears a space beside the couch. She logs the session and dinner. That is her whole first day.",
)
txt(32, y + 24, "TUESDAY    /    8.10 AM", 10, "Bold", accent)
y = para(
    32,
    y + 50,
    211,
    "At breakfast she logs her toast and a glass of water. She takes the day off training. She asks Akin how much protein she has logged. He can draw on the breakfast she confirmed. By bedtime she has reached level two.",
)
para(
    32,
    582,
    412,
    "Maya is a fictional example. The Android screens throughout this paper use demo accounts and illustrate individual features.",
    10,
    14,
    muted,
)

page(4, "Nutrition")
title("THE CAMERA MISSED THE OIL.")
art("campaign/breakfast.webp", 32, 125, 416, 162, True)
art("screenshots/capture-meal@2x.webp", 303, 308, 138, 298, rounded=True)
y = block(
    32,
    321,
    249,
    "01   /   Take a photograph",
    "The eggs and avocado are easy to see. The oil in the pan is harder to spot. With consent, the photo feature proposes foods and portions for Maya to review.",
)
y = block(
    32,
    y,
    249,
    "02   /   Correct the draft",
    "Maya searches for the oil and changes two slices of toast to one. A camera cannot weigh a slice or see every ingredient. She can also enter the meal manually.",
)
block(
    32,
    y,
    249,
    "03   /   Confirm the entry",
    "Only confirmation puts the photo draft into her log. The app scales each food’s values per 100 g to the portion she accepts.",
)
txt(305, 620, "ANDROID    /    CAPTURE", 8, "Bold", muted)

page(5, "Target calculation")
title("WHERE THE NUMBERS COME FROM")
phone("nutrition", "NUTRITION")
y = para(
    32,
    151,
    211,
    "The website calculator and the API use the same formula. Try this fictional maintenance profile to see the arithmetic.",
    12,
    17,
)
y = block(
    32,
    y + 20,
    212,
    "Resting energy",
    "The Mifflin-St Jeor equation uses weight, height, age and a sex offset. For 70 kg, 168 cm, age 30 and the female offset, the calculation is",
)
txt(32, y - 6, "700 + 1,050 - 150 - 161 = 1,439", 12, "Bold", accent)
y = block(
    32,
    y + 32,
    210,
    "Activity and goal",
    "Moderate activity multiplies the estimate by 1.55. Maintenance adds no adjustment. Rounded to a whole number, the result is",
)
txt(32, y, "2,230 kcal / day", 26, "Head", accent)
para(
    32,
    585,
    416,
    "The calculator applies a minimum to the final energy target. The result is a population-based estimate. Individual needs vary. The screen shows a separate demo profile.",
    10,
    14,
    muted,
)

page(6, "Training", True)
title("A SMALLER SESSION STILL FITS.")
phone("workouts", "WORKOUTS")
y = block(
    32,
    158,
    210,
    "Start with the plan",
    "A planned strength session gives you a place to start. Look at the exercises, the sets and the equipment before committing your evening.",
)
y = block(
    32,
    y + 8,
    210,
    "Change the session",
    "When the gym is out of reach, browse the library for a movement that fits the space you have. Maya picks shadow boxing because she can practise her footwork without a bag.",
)
block(
    32,
    y + 8,
    210,
    "Keep an honest record",
    "Log what you actually did. The workout award is the same whether the session involved a barbell or an empty patch of carpet.",
)
para(32, 586, 404, "A useful question for your coach", 10, 14, accent)
txt(32, 612, "“I have ten minutes and no gear. What can I practise?”", 14, "Bold")

page(7, "Progression")
title("TWO DAYS, ONE LEVEL UP.")
para(
    32,
    136,
    412,
    "Experience points (XP) come from recorded activity. Here is Maya’s complete score, starting at zero.",
    13,
    18,
)
for i, (name, a, b) in enumerate(
    [
        ("ACTIVITY", "MON", "TUE"),
        ("First entry of the day", "20", "20"),
        ("One logged meal", "10", "10"),
        ("One completed workout", "30", "0"),
        ("Water logged", "0", "5"),
        ("Recovery bonus", "0", "15"),
        ("Daily total", "60", "50"),
    ]
):
    y = 199 + i * 27
    box(32, y - 17, 416, 0.6, rule)
    for x, s in zip([32, 319, 400], [name, a, b]):
        txt(
            x,
            y,
            s,
            11,
            "Bold" if i in [0, 6] else "Body",
            accent if i in [0, 6] else ink,
        )
box(32, 387, 416, 10, rule)
box(32, 387, 416 * 60 / 225, 10, black)
box(32 + 416 * 60 / 225, 387, 416 * 50 / 225, 10, sea)
box(32 + 416 / 3, 382, 2, 20, black)
txt(32, 416, "0 XP", 9, "Bold")
txt(145, 416, "75  /  LEVEL 2", 9, "Bold")
txt(371, 416, "225  /  LEVEL 3", 9, "Bold")
txt(32, 454, "110 XP   /   Maya finishes Tuesday at level 2.", 19, "Head", accent)
y = para(
    32,
    481,
    414,
    "A recovery day requires a workout in the previous two days, no workout today and a meal, water or weight entry today. An empty day adds nothing. A weigh-in earns 15 XP regardless of the reading.",
)
para(
    32,
    y + 13,
    414,
    "Only the first four meals, two workouts, one water entry and one weigh-in score each day. The daily ceiling is 150 XP. These limits give a player a reason to come back tomorrow without a reason to keep logging tonight.",
)

page(8, "Fighter coaches", True)
title("WHO IS IN YOUR CORNER?")
para(
    32,
    137,
    411,
    "Tone matters when you ask for help. Pick a fictional AI coach whose voice you would want to hear on the walk home after a difficult session.",
    13,
    18,
)
for i, (face, name, style, copy) in enumerate(
    [
        (
            "akin",
            "Akin Celsus",
            "STRIKING   /   FREE",
            "The Melbourne striker brings the energy of a training partner. He is just as ready to celebrate your return after a week away.",
        ),
        (
            "sanzo",
            "Sumo",
            "GRAPPLING   /   FREE",
            "A joyful veteran of the sumo ring who makes a first session feel like an occasion. Try him when you are starting from scratch.",
        ),
        (
            "anderson",
            "Anderson Pike",
            "STRENGTH   /   LEVEL 3",
            "Quiet and methodical, Anderson puts form first. At 225 XP, Maya can bring him into her corner without paying.",
        ),
    ]
):
    y = 204 + 132 * i
    box(32, y, 416, 0.65, rule)
    art(f"coaches/{face}/portrait-hd.webp", 32, y + 5, 115, 122)
    txt(166, y + 31, name, 22, "Head")
    txt(166, y + 50, style, 9, "Bold", accent)
    para(166, y + 70, 272, copy, 10.8, 14)
txt(
    32,
    614,
    "Changing coaches changes the conversation. The scoring rules stay the same.",
    10,
    "Bold",
    accent,
)

page(9, "System design")
title("WHO GETS THE FINAL SAY?")
para(
    32,
    136,
    415,
    "Suppose Maya asks for a breakfast idea before training. She has saved a peanut allergy. Three different decisions sit behind the answer.",
    13,
    18,
)
for i, (actor, action, detail) in enumerate(
    [
        (
            "SOFTWARE",
            "Filter the options",
            "When choosing recipes, the service excludes recorded allergen matches. A coach persona cannot waive that filter.",
        ),
        (
            "AI COACH",
            "Explain the choice",
            "The coach can describe a suitable option in everyday language. The model can make mistakes or miss an ingredient.",
        ),
        (
            "PLAYER",
            "Check the ingredients",
            "Maya checks labels and preparation details, including possible cross-contact. She decides what to eat and what to log.",
        ),
    ]
):
    y = 214 + 94 * i
    box(32, y - 16, 416, 0.6, rule)
    txt(32, y, actor, 10, "Bold", accent)
    txt(150, y, action, 16, "Head")
    para(150, y + 20, 298, detail, 11, 15)
box(32, 490, 416, 121, black)
txt(48, 520, "WHEN AN AI PROVIDER IS UNAVAILABLE", 16, "Head", cyan)
para(
    48,
    544,
    381,
    "The service can fall back to a rule-based response. If a paid AI request falls back to this reduced mode, the system releases the reserved credits. Manual logs and the target calculator work independently of the model.",
    11,
    15,
    paper,
)

page(10, "Privacy & limits")
title("WHAT YOUR COACH REMEMBERS")
phone("coach", "COACH CHAT")
y = block(
    32,
    151,
    210,
    "Before you share",
    "AI features require consent. Relevant information, such as a meal photo or chat context, may go to an external model provider. Keep unrelated details out of frame.",
)
y = block(
    32,
    y,
    210,
    "After the conversation",
    "If your coach proposes remembering that you train at home, you choose whether to approve it. You can remove saved facts individually or clear them together.",
)
block(
    32,
    y,
    210,
    "After a photo",
    "The service strips photo metadata and normally deletes the image within a day of analysis. You can opt in to longer retention to improve recognition.",
)
box(32, 570, 416, 0.7, rule)
para(
    32,
    591,
    414,
    "AquaZeroFit is for general wellness. It cannot diagnose an injury, prescribe treatment or certify that a meal is safe. Ask a qualified healthcare professional about individual medical needs.",
    10,
    14,
    muted,
)

page(11, "Access & business model", True)
title("WHAT DOES A PLAYER PAY FOR?")
para(
    32,
    140,
    410,
    "Maya can keep logging meals and training after her daily AI allowance runs out. The paid tier is designed for people who want to use the coach or photo analysis more often.",
    13,
    18,
)
for i, (amt, unit) in enumerate([("10", "FREE"), ("60", "PREMIUM")]):
    x = 32 + i * 214
    box(x, 223, 202, 0.8, rule)
    txt(x, 275, amt, 49, "Head", cyan)
    txt(x + 68, 250, unit, 10, "Bold")
    txt(x + 68, 270, "AI credits per day", 11)
y = block(
    32,
    322,
    414,
    "How the allowance works",
    "Different AI tasks can cost different amounts. Credits track usage. The service records transactions and calculates the balance from their history. Check the price and billing period shown at checkout before subscribing.",
)
y = block(
    32,
    y + 6,
    414,
    "What Telegram Stars unlock",
    "Where enabled, a player can spend Telegram Stars to access a locked coach early. Every level-locked coach also has a path through play. Paying for access does not add XP to the player’s record.",
)
block(
    32,
    y + 6,
    415,
    "What stays inside the game",
    "XP measures activity. AI credits cover feature use. Telegram Stars are a payment option. AquaZeroFit offers no cryptocurrency or investment in this paper, and makes no promise of a future token or financial return.",
)

page(12, "Getting started & references")
title("START WITH ONE ENTRY.")
para(
    32,
    138,
    410,
    "Open the app where you already spend time. Pick a coach and log something ordinary. Tomorrow, ask a question about the day you actually had.",
    13,
    18,
)
link(32, 215, "Open Telegram", "https://t.me/AquaZeroFitBot/app")
link(182, 215, "Use the browser", site + "/sign-in?mode=register")
link(333, 215, "Explore Android", site + "/google-play")
art("campaign/arena.webp", 32, 242, 416, 106, True)
txt(32, 389, "CHECK THE WORK", 22, "Head")
para(
    32,
    412,
    410,
    "The software is published under AGPL-3.0-or-later. The links below open the product rules, implementation and terms. Live features and purchase options depend on the platform and service configuration.",
    11,
    15,
)
for i, (name, url) in enumerate(
    [
        (
            "01    Scoring and levels",
            repo + "/blob/main/packages/shared/src/gamification.ts",
        ),
        (
            "02    Energy calculation",
            repo + "/blob/main/packages/shared/src/targets.ts",
        ),
        ("03    Fighter roster", repo + "/blob/main/packages/shared/src/coaches.ts"),
        ("04    Safety and limits", site + "/safety"),
        ("05    Privacy notice", site + "/privacy"),
        ("06    Terms and allowances", site + "/terms"),
    ]
):
    link(32 + 212 * (i % 2), 490 + 32 * (i // 2), name, url)
box(32, 576, 416, 0.65, rule)
txt(32, 599, "AquaZeroFit", 16, "Head")
txt(
    32,
    615,
    "Android captures and character artwork from the AquaZeroFit project.",
    9,
    "Body",
    muted,
)
c.save()
