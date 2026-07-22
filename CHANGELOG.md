# Changelog

## 1.1.6 - 2026-07-22

- Fixed Home active highlighting when Home Assistant opens the first dashboard view as `/dashboard/0`.
- Treat `/dashboard/0` as a match for configured Home links that point to `/dashboard` or `/dashboard/home`.

## 1.1.5 - 2026-07-22

- Fixed sidebar active menu highlighting on fresh page loads and direct dashboard URLs.
- Normalized route matching so menu paths with query strings, hashes, or trailing slashes still match the current Home Assistant view.
