Resonory logo kit (concept 01, "a note and its echo")
=====================================================

Colours
  #131211  ground (dark)
  #FCFCFC  mark and text (light)

Wordmark
  Resonory Primary (packages/ui/fonts/Resonory-primary.woff2), Display Semibold instance
  (opsz 48, wght 600), tracking -2%, with the font's own kerning. Converted to outlines,
  so no font is needed to open the files.

Folders
  01-Symbol             The mark alone
  02-Horizontal-Lockup  Mark + "Resonory" side by side
  03-Stacked-Lockup     Mark above "Resonory"
  04-App-Icon           1024 master (square, full bleed for app stores) + rounded preview, PNG 1024-128
  05-Favicon            favicon.ico (16/32/48), favicon.svg, PNG 16/32/48/128 (also the Chrome
                        extension icon sizes), apple-touch-icon (180), android-chrome 192/512

Formats in 01-03
  SVG   vector, for web and design tools
  PDF   vector, for print and documents
  PNG   512, 1024 and 2048 px wide
  WebP  1024 px wide, lossless

Variants in 01-03
  light_transparent  #FCFCFC mark, transparent ground. Use on dark backgrounds.
  dark_transparent   #131211 mark, transparent ground. Use on light backgrounds.
  light_on-dark      #FCFCFC on a #131211 ground, with clear space included.
  dark_on-light      #131211 on a #FCFCFC ground, with clear space included.

Construction (artwork units)
  Two identical pills, 151 x 67, radius 33.5. The second is offset 48 right and 43 down.
  Their overlap is cut out (even-odd fill). Overall 199 x 110.
  x = mark height. Clear space: half of x on every side. Mark-to-wordmark gap: half of x.
  Minimum size: mark 16 px wide, horizontal lockup 88 px wide.

Rules
  One colour only, always solid. No tints, outlines, gradients or effects.
  The overlap is always a true cut-out, so the background shows through.
