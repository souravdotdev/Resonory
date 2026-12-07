# Notices

This folder is a vendored subset of the Stageshow kit (`kit/` of the Stageshow skill, version 1.1.1,
package version 0.1.0), copyright (c) 2026 Benji Taylor, MIT licensed. The licence is in `LICENSE`
beside this file and must stay with these files.

What is here: the stage, the window frame, and the parts the sign-in screen's faux app picture uses
(`Bar`, `Text`, `Button`, `Badge`, `Field`, `Row`, `Card`, `Avatar`, `Check`, `Spinner`, `Collapse`,
`Popover`, `Roll`, `States`, `Swap`), unchanged from upstream apart from this notice. Only the
files those parts import were copied; the upstream examples, playground, filming scripts and brand
registry are not part of this repository. `index.ts` is ours.

The upstream notice follows, as it applies to the kit's source.

---

Stageshow source is MIT licensed; see `LICENSE`.

Product and operating-system names, familiar device geometry, app icons, and illustrated interfaces
are used as examples. Those names and marks remain with their owners; the Stageshow license does not
grant trademark rights or imply endorsement. Adapt examples to the product you are illustrating.

No third-party fonts are bundled. The app icons and brand registry in the upstream package
(`assets/`, `kit/brands/`) carry their own licences and are not copied here. `Icon` draws its glyphs
with `lucide-react` (ISC), a dependency of `apps/web`.
