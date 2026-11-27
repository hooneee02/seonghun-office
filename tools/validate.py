#!/usr/bin/env python3
"""Static checks for work/seonghun-office (HTML structure, JS syntax, asset paths, DOM ids)."""
import json
import os
import re
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = ROOT
INDEX = os.path.join(SITE, "index.html")
APP = os.path.join(SITE, "assets", "app.js")
CSS = os.path.join(SITE, "assets", "styles.css")

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
        "meta", "param", "source", "track", "wbr"}
OPTIONAL_CLOSE = {"li", "p", "option", "tr", "td", "th"}

errors, warnings = [], []


class Checker(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.ids = {}
        self.refs = []          # (tag, attr, value, line)
        self.labels = []
        self.buttons = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "button":
            self.buttons += 1
        if "id" in a:
            if a["id"] in self.ids:
                errors.append("duplicate id: %s (line %d)" % (a["id"], self.getpos()[0]))
            self.ids[a["id"]] = self.getpos()[0]
        for attr in ("src", "href"):
            if attr in a and a[attr]:
                self.refs.append((tag, attr, a[attr], self.getpos()[0]))
        if a.get("for"):
            self.labels.append(a["for"])
        if tag not in VOID:
            self.stack.append((tag, self.getpos()[0]))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if self.stack and self.stack[-1][0] == tag:
            self.stack.pop()

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.stack:
            errors.append("stray closing </%s> at line %d" % (tag, self.getpos()[0]))
            return
        if self.stack[-1][0] == tag:
            self.stack.pop()
            return
        # allow implicit closing of optional tags
        for depth in range(len(self.stack) - 1, -1, -1):
            if self.stack[depth][0] == tag:
                for skipped in self.stack[depth + 1:]:
                    if skipped[0] not in OPTIONAL_CLOSE:
                        errors.append("unclosed <%s> opened at line %d (closing </%s> at %d)"
                                      % (skipped[0], skipped[1], tag, self.getpos()[0]))
                del self.stack[depth:]
                return
        errors.append("closing </%s> at line %d has no opening tag" % (tag, self.getpos()[0]))


html = open(INDEX, encoding="utf-8").read()
checker = Checker()
checker.feed(html)
checker.close()
for tag, line in checker.stack:
    if tag not in OPTIONAL_CLOSE:
        errors.append("unclosed tag <%s> opened at line %d" % (tag, line))

# asset references
for tag, attr, value, line in checker.refs:
    if value.startswith("#") or value.startswith("http") or value.startswith("data:"):
        continue
    target = os.path.join(SITE, value.split("?")[0])
    if not os.path.exists(target):
        errors.append("missing file for %s=%s (line %d)" % (attr, value, line))

# labels -> ids
for f in checker.labels:
    if f not in checker.ids:
        warnings.append("label for=\"%s\" has no matching id" % f)

# ---- JS syntax ----
js = open(APP, encoding="utf-8").read()
try:
    import esprima
    esprima.parseScript(js, {"tolerant": False})
    js_ok = True
except ImportError:
    js_ok = None
    warnings.append("esprima not installed: JS syntax not parsed")
except Exception as exc:  # noqa: BLE001
    js_ok = False
    errors.append("JS syntax error: %s" % exc)

# ---- JS id references ----
used_ids = set(re.findall(r"\$\('#([A-Za-z0-9_-]+)'\)", js))
missing = sorted(i for i in used_ids if i not in checker.ids)
for i in missing:
    errors.append("JS references #%s but HTML has no such id" % i)

# every HTML id should ideally be used or be a target (report as info)
unused = sorted(i for i in checker.ids if i not in used_ids)

# ---- JS data hooks ----
for sel in re.findall(r"\$\$\('([^']+)'\)", js):
    if sel.startswith("[data-"):
        attr = sel.strip("[]").split("=")[0]
        if attr not in html:
            warnings.append("JS selector %s has no matching element" % sel)

# ---- CSS checks ----
css = open(CSS, encoding="utf-8").read()
depth, line_no = 0, 1
for ch in css:
    if ch == "\n":
        line_no += 1
    elif ch == "{":
        depth += 1
    elif ch == "}":
        depth -= 1
        if depth < 0:
            errors.append("CSS extra } near line %d" % line_no)
            depth = 0
if depth != 0:
    errors.append("CSS unbalanced braces (depth %d at EOF)" % depth)

defined = set(re.findall(r"(--[a-z0-9-]+)\s*:", css))
used_vars = set(re.findall(r"var\((--[a-z0-9-]+)", css)) | set(
    re.findall(r"setProperty\('(--[a-z0-9-]+)'", js)) | {"--x", "--y"}
missing_vars = sorted(v for v in used_vars if v not in defined)
for v in missing_vars:
    warnings.append("CSS variable %s used but not defined in :root" % v)

# ---- personal data guard ----
bad_patterns = {
    "phone": r"01[0-9][-.\s]?\d{3,4}[-.\s]?\d{4}",
    "email": r"[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}",
    "student id": r"\b2111\d{5}\b",
    "birthdate": r"\b2002[-.]?11[-.]?14\b|\b02[-.]?11[-.]?14\b",
    "resident id": r"\b\d{6}[-]\d{7}\b",
    "account": r"\b\d{3}-\d{2,6}-\d{4,6}\b",
}
for name, pattern in bad_patterns.items():
    for path, text in (("index.html", html), ("app.js", js), ("styles.css", css)):
        for m in re.finditer(pattern, text):
            errors.append("possible %s in %s: %s" % (name, path, m.group(0)))

# address / school mentions
for word in ("목포", "연산동", "상동", "과학대", "qkrtjdgns", "qwer021114"):
    if word in html or word in js:
        errors.append("sensitive keyword found: %s" % word)

# ---- summary ----
print("ids:", len(checker.ids), "| buttons:", checker.buttons, "| js syntax:", js_ok)
print("unused ids (ok):", ", ".join(unused) if unused else "-")
if warnings:
    print("\nWARNINGS (%d)" % len(warnings))
    for w in warnings:
        print(" -", w)
if errors:
    print("\nERRORS (%d)" % len(errors))
    for e in errors:
        print(" ✗", e)
    sys.exit(1)

print("\nAll static checks passed.")
