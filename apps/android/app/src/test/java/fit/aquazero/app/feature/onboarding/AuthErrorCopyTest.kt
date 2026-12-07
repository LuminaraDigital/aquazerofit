package fit.aquazero.app.feature.onboarding

import fit.aquazero.app.core.model.ApiResult
import fit.aquazero.app.core.model.CaptchaRequirement
import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.IOException

/**
 * Mapping from an auth API failure to the copy the user sees.
 *
 * The live failure this pins is a Cloud Run or billing 503 that arrives as
 * HTML rather than the JSON error envelope: that used to surface as
 * "check your details", as if the password were wrong.
 */
class AuthErrorCopyTest {

    private val messages = SignInMessages(
        generic = "generic",
        offline = "offline",
        serverTrouble = "server-trouble",
        challengeUnavailable = "unavailable",
        challengeFailed = "failed",
        challengeCancelled = "cancelled",
    )

    @Test
    fun `a transport failure is the offline copy`() {
        assertEquals(
            "offline",
            authFailureMessage(ApiResult.Failure.Network(IOException("offline")), messages),
        )
    }

    @Test
    fun `a malformed body is server trouble, not a credentials typo`() {
        val failure = ApiResult.Failure.Malformed(IllegalArgumentException("<html>503</html>"))

        assertEquals("server-trouble", authFailureMessage(failure, messages))
    }

    @Test
    fun `a 5xx is server trouble even when the envelope has a message`() {
        listOf(500, 502, 503, 504).forEach { status ->
            val failure = ApiResult.Failure.Api(
                httpStatus = status,
                code = "HTTP_$status",
                message = "Service Unavailable",
            )
            assertEquals(status.toString(), "server-trouble", authFailureMessage(failure, messages))
        }
    }

    @Test
    fun `a 401 keeps the server credentials message`() {
        val failure = ApiResult.Failure.Api(
            httpStatus = 401,
            code = "INVALID_CREDENTIALS",
            message = "Email or password is incorrect",
        )

        assertEquals("Email or password is incorrect", authFailureMessage(failure, messages))
    }

    @Test
    fun `a 400 with a blank message falls back to the generic credentials copy`() {
        val failure = ApiResult.Failure.Api(
            httpStatus = 400,
            code = "VALIDATION_FAILED",
            message = "  ",
        )

        assertEquals("generic", authFailureMessage(failure, messages))
    }

    @Test
    fun `a 429 keeps the server message`() {
        val failure = ApiResult.Failure.Api(
            httpStatus = 429,
            code = "RATE_LIMITED",
            message = "Too many attempts. Try again shortly.",
        )

        assertEquals("Too many attempts. Try again shortly.", authFailureMessage(failure, messages))
    }

    @Test
    fun `captcha load uses the connection copy only for a real network error`() {
        assertEquals(
            "unavailable",
            captchaLoadErrorMessage(ApiResult.Failure.Network(IOException()), messages),
        )
    }

    @Test
    fun `captcha load uses server trouble for a 5xx, not check your connection`() {
        val failure = ApiResult.Failure.Api(httpStatus = 500, code = "HTTP_500", message = "down")

        assertEquals("server-trouble", captchaLoadErrorMessage(failure, messages))
    }

    @Test
    fun `captcha load uses server trouble for a malformed body`() {
        val failure = ApiResult.Failure.Malformed(IllegalArgumentException("html"))

        assertEquals("server-trouble", captchaLoadErrorMessage(failure, messages))
    }

    @Test
    fun `captcha load uses server trouble for a non-404 4xx, not the connection copy`() {
        val failure = ApiResult.Failure.Api(httpStatus = 403, code = "FORBIDDEN", message = "no")

        assertEquals("server-trouble", captchaLoadErrorMessage(failure, messages))
    }

    @Test
    fun `register aborts a 5xx captcha lookup with server trouble`() {
        val requirement = CaptchaRequirement.Unavailable(
            ApiResult.Failure.Api(httpStatus = 503, code = "HTTP_503", message = "down"),
        )

        assertEquals(
            SignInStep.Abort("server-trouble"),
            registerStepFor(requirement, messages),
        )
    }

    @Test
    fun `password reset uses the same captcha load copy as register`() {
        val requirement = CaptchaRequirement.Unavailable(
            ApiResult.Failure.Malformed(IllegalArgumentException("html")),
        )

        assertEquals(
            registerStepFor(requirement, messages),
            passwordResetStepFor(requirement, messages),
        )
        assertEquals(
            SignInStep.Abort("server-trouble"),
            passwordResetStepFor(requirement, messages),
        )
    }
}
