package fit.aquazero.app.core.ui

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class GreetingNameTest {
    @Test
    fun usesTheFirstWordOfARealDisplayName() {
        assertEquals("Sam", givenNameForGreeting("Sam Rivers", "sam@example.com"))
    }

    @Test
    fun returnsNullWhenThereIsNoDisplayName() {
        assertNull(givenNameForGreeting("", "qa-j-desktop-1795@example.com"))
        assertNull(givenNameForGreeting(null, "ada@example.com"))
    }

    @Test
    fun doesNotGreetWithAGeneratedEmailPrefix() {
        assertNull(givenNameForGreeting("qa-j-desktop-1795", "qa-j-desktop-1795@example.com"))
    }

    @Test
    fun stillGreetsAShortAlphabeticNameThatMatchesTheEmailPrefix() {
        assertEquals("Ada", givenNameForGreeting("Ada", "ada@example.com"))
    }

    @Test
    fun keepsAFullRealNameOnProfileSurfaces() {
        assertEquals("Sam Rivers", visibleProfileName("Sam Rivers", "sam@example.com"))
    }

    @Test
    fun keepsAShortAlphabeticNameThatMatchesTheEmailPrefixOnProfileSurfaces() {
        assertEquals("Ada", visibleProfileName("Ada", "ada@example.com"))
    }

    @Test
    fun hidesEmptyAndGeneratedEmailPrefixesOnProfileSurfaces() {
        assertNull(visibleProfileName("", "tundji+qa1129@mail.grokbot.com"))
        assertNull(visibleProfileName(null, "tundji+qa1129@mail.grokbot.com"))
        assertNull(visibleProfileName("tundji+qa1129", "tundji+qa1129@mail.grokbot.com"))
        assertNull(visibleProfileName("qa-j-desktop-1795", "qa-j-desktop-1795@example.com"))
    }
}
