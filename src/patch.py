#!/usr/bin/env python3
"""Assert-or-die string patching.

Plain str.replace() returns the text unchanged when the anchor does not match,
which silently does nothing. That has now caused three separate failures in
this build, so every edit goes through here and dies loudly instead.
"""
import sys


def sub(text, old, new, what, count=1):
    n = text.count(old)
    if n != count:
        sys.exit(f'PATCH FAILED [{what}]: anchor matched {n} time(s), expected {count}\n'
                 f'  anchor: {old[:120]!r}')
    return text.replace(old, new, count)


def insert_before(text, anchor, block, what):
    return sub(text, anchor, block + anchor, what)


def require(text, needle, what):
    if needle not in text:
        sys.exit(f'CHECK FAILED [{what}]: {needle[:120]!r} not present')
    return True
