"use client";

import { Picker } from "./picker";
import { CornerIconVariant } from "./variant-corner-icon";
import { FooterActionVariant } from "./variant-footer-action";
import { OverflowMenuVariant } from "./variant-overflow-menu";

/**
 * Prototype round for the Item delete control on a Library card (issue #298, spec #297). Isolated: nothing
 * outside this folder imports from it, and it is deleted once a placement is chosen. Open
 * /prototypes/delete-item; flip with 1-3, the arrow keys or `?v=`; R restores the sample Library.
 */
const variants = [
  { name: "Corner icon", render: () => <CornerIconVariant /> },
  { name: "Overflow menu", render: () => <OverflowMenuVariant /> },
  { name: "Footer action", render: () => <FooterActionVariant /> },
];

export default function DeleteItemPrototypePage() {
  return <Picker variants={variants} />;
}
