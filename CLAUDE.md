# Working in this repo

- Don't add code comments unless the logic is particularly complex or a comment is explicitly asked for. Prefer clear names and small functions.
- Use an `enum` instead of a union of string literals.
- An optional field is already nullable, so write `note?: string`, not `note?: string | null`.
- Don't add `as const` to an object or array that doesn't need its literal types.
