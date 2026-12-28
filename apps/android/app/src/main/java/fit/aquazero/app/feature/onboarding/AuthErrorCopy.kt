package fit.aquazero.app.feature.onboarding

import fit.aquazero.app.core.model.ApiResult

/**
 * User-visible copy for an auth API failure (sign-in, register, and the
 * Google token exchange, which share the same mapping).
 *
 * A 5xx, or a body we could not read (an HTML 503 page, truncated JSON), is
 * trouble on our end, not a typo in the password. A 4xx keeps the server's
 * message, or the generic credentials copy when that message is blank. A
 * transport failure stays the offline copy.
 */
internal fun authFailureMessage(
    failure: ApiResult.Failure,
    messages: SignInMessages,
): String = when (failure) {
    is ApiResult.Failure.Network -> messages.offline
    is ApiResult.Failure.Malformed -> messages.serverTrouble
    is ApiResult.Failure.Api ->
        if (failure.httpStatus >= 500) {
            messages.serverTrouble
        } else {
            failure.message.ifBlank { messages.generic }
        }
}

/**
 * Copy shown when `GET /auth/captcha` cannot be resolved.
 *
 * A real transport failure still asks the user to check their connection.
 * Anything else (5xx, a malformed body, other HTTP errors) means the
 * connection itself is not the problem, so the connection copy would be a
 * lie.
 */
internal fun captchaLoadErrorMessage(
    failure: ApiResult.Failure,
    messages: SignInMessages,
): String = when (failure) {
    is ApiResult.Failure.Network -> messages.challengeUnavailable
    else -> messages.serverTrouble
}
