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
}
