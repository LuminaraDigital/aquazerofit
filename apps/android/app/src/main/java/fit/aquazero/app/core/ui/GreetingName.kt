package fit.aquazero.app.core.ui

/**
 * The name we put in a greeting. Registration used to store the email prefix
 * when no display name was given, which produced greetings like
 * "Hey, qa-j-desktop-1795". Missing names, and prefixes that look generated
 * rather than chosen, are treated as no name so the UI can say "Hey there".
 */
fun givenNameForGreeting(displayName: String?, email: String?): String? {
    val name = displayName?.trim().orEmpty()
    if (name.isEmpty()) return null
    val local = email?.substringBefore('@')?.trim()
    if (
        !local.isNullOrEmpty() &&
        name.equals(local, ignoreCase = true) &&
        looksGeneratedLocal(local)
    ) {
        return null
    }
    return name.substringBefore(' ').ifBlank { null }
}

private fun looksGeneratedLocal(local: String): Boolean =
    local.any { it.isDigit() || it == '.' || it == '+' || it == '_' } || local.length > 24
