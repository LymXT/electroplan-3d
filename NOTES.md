# NOTES

- Stage 1: Imported all Ukrainian labels/marks used by `norms.ts` and `prices.ts` from `src/i18n/uk.ts` so no Cyrillic literals exist outside `uk.ts`.
- Stage 1: Used Tailwind CSS v3 (`tailwind.config.js` + `postcss.config.js`) and React 18 for full compatibility with `@react-three/fiber` v8 and `@react-three/drei` v9.
- Stage 4: Split `three` and `@react-three/*` into dedicated Rollup manual chunks in `vite.config.ts` so `npm run build` completes with zero chunk-size warnings.
- Stage 5: Bound tool and undo/redo keyboard shortcuts using physical `KeyboardEvent.code` (`KeyV`, `KeyR`, `KeyS`, `KeyL`, `KeyZ`, `KeyY`) so hotkeys work seamlessly even when Ukrainian Cyrillic keyboard layout is active.
- Stage 5: Formatted CSV export with UTF-8 BOM (`\uFEFF`) and semicolon (`;`) delimiter for direct opening in regional Excel with Ukrainian Cyrillic.
