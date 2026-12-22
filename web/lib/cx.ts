/**
 * Joins class names and drops the falsy ones: cx("a", isOn && "b").
 *
 * It does not resolve conflicts between Tailwind classes, so a component
 * should never be handed two classes that set the same property.
 */
export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
