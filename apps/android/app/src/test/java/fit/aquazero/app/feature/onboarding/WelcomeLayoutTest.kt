package fit.aquazero.app.feature.onboarding

import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Sizing of the welcome hero mark and header padding on short screens.
 *
 * A 360 x 640 dp phone at font scale 1.0 used to clip "YOUR AI WELLNESS
 * COACH" because the 160.dp mark and the display title could not both fit
 * in the pager, and the slide did not scroll.
 */
class WelcomeLayoutTest {

    @Test
    fun `a tall pager keeps the full 160 dp mark`() {
        assertEquals(160.dp, welcomeMarkSize(401.dp))
        assertEquals(160.dp, welcomeMarkSize(WelcomeCompactPagerHeight))
    }

    @Test
    fun `a short pager shrinks the mark`() {
        assertEquals(96.dp, welcomeMarkSize(399.dp))
        assertEquals(96.dp, welcomeMarkSize(WelcomeVeryCompactPagerHeight))
    }

    @Test
    fun `a very short pager shrinks the mark further`() {
        assertEquals(72.dp, welcomeMarkSize(299.dp))
        assertEquals(72.dp, welcomeMarkSize(180.dp))
    }

    @Test
    fun `a short phone tightens the header so the pager keeps height`() {
        // 360 x 640 dp after system-bar padding is below the compact line.
        assertEquals(16.dp, welcomeHeaderTopPadding(640.dp))
        assertEquals(16.dp, welcomeHeaderTopPadding(679.dp))
        assertEquals(40.dp, welcomeHeaderTopPadding(WelcomeCompactScreenHeight))
        assertEquals(40.dp, welcomeHeaderTopPadding(800.dp))
    }

    @Test
    fun `the compact mark is always smaller than the default mark`() {
        assertTrue(welcomeMarkSize(200.dp) < welcomeMarkSize(400.dp))
        assertTrue(welcomeMarkSize(300.dp) < welcomeMarkSize(400.dp))
    }
}
