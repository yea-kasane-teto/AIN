"""Build the optional first-load font with fonttools and brotli. No build step is needed to serve AIN."""
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
fonts = root / "assets/fonts"
files = [*root.glob("*.html"), *root.glob("src/**/*.js"), *root.glob("src/**/*.css")]
characters = {chr(code) for code in range(32, 127)}
for file in files:
    characters.update(file.read_text(encoding="utf-8"))

font = TTFont(fonts / "PretendardVariable.woff2")
options = subset.Options()
options.name_IDs += [13, 14]  # Keep license information.
builder = subset.Subsetter(options)
builder.populate(text="".join(sorted(characters)))
builder.subset(font)

# The original font's name is reserved under the SIL Open Font License.
for record in font["name"].names:
    if record.nameID in (1, 3, 4, 6, 16, 25):
        name = record.toUnicode().replace("Pretendard", "AINText")
        record.string = name.encode(record.getEncoding())
font.save(fonts / "ain-text.woff2")
